-- 3단계: 셀러 알림함 + 문자·알림톡 발송함
-- 문구와 조건은 src/lib/domain/notify.ts(deriveNotifications)와 같습니다.
-- 대부분 "지연 트리거(deferrable initially deferred)"로 만들어 한 요청(트랜잭션)이 끝난 최종 상태를 보고 알림을 만듭니다.
-- (예: 행사 취소는 신청을 먼저 취소한 뒤 행사를 취소하므로, 끝난 상태에서 보면 '행사 취소'로 판단해 개별 취소 알림을 보내지 않음)

create table public.notifications (
  id text primary key default ('m-' || gen_random_uuid()),
  seller_id text not null references public.sellers (id) on delete cascade,
  kind text not null check (kind in ('APPROVED', 'REJECTED', 'CANCELLED', 'BOOTH_MOVED', 'WAITLIST_OPEN',
                                     'DOC_VERIFIED', 'DOC_REJECTED', 'PENALTY', 'URGENT_NOTICE', 'NEW_EVENT')),
  title text not null,
  body text not null,
  link text,
  ref text,
  created_at timestamptz not null default clock_timestamp(),
  read_at timestamptz,
  sms text not null default 'QUEUED' check (sms in ('QUEUED', 'SENT', 'SKIPPED')),
  sent_at timestamptz
);
create index notifications_seller_idx on public.notifications (seller_id, created_at desc);
create unique index notifications_ref_key on public.notifications (ref) where ref is not null;
create index notifications_queue_idx on public.notifications (sms) where sms = 'QUEUED';

create or replace function public.is_seeding() returns boolean
language sql stable as $$ select coalesce(current_setting('app.seeding', true), '') = 'on' $$;

create or replace function public.penalty_label(t text) returns text
language sql immutable as $$
  select case t when 'WARNING' then '경고' when 'NO_SHOW' then '노쇼' when 'LATE_CANCEL' then '당일 취소'
                when 'RESTRICT' then '입점 제한' else '제한 해제' end;
$$;

create or replace function public.notify(p_seller_id text, p_kind text, p_title text, p_body text, p_link text, p_ref text default null)
returns void
language sql security definer set search_path = public as $$
  insert into public.notifications (seller_id, kind, title, body, link, ref, sms)
  values (p_seller_id, p_kind, p_title, p_body, p_link, p_ref, case when p_kind = 'DOC_VERIFIED' then 'SKIPPED' else 'QUEUED' end)
  on conflict (ref) where ref is not null do nothing;
$$;

-- ───────────────────────── 신청 상태 · 부스 변경 ─────────────────────────
create or replace function public.notify_application_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_app public.applications;
  v_event public.events;
  v_booth text;
begin
  if public.is_seeding() then return null; end if;
  select * into v_app from public.applications where id = new.id;
  select * into v_event from public.events where id = new.event_id;
  if v_app.id is null or v_event.id is null then return null; end if;
  -- 지연 실행이므로 이 트리거가 만든 변화(new.status)를 기준으로 알림
  if new.status = 'APPROVED' then
    select number into v_booth from public.booths where id = new.booth_id;
    perform public.notify(new.seller_id, 'APPROVED', '[입점 확정] ' || v_event.name,
      coalesce(v_booth, '') || ' 부스로 입점이 확정되었습니다. 내 신청 현황에서 행사 안내문을 꼭 확인해 주세요.', '/my');
  elsif new.status = 'REJECTED' then
    perform public.notify(new.seller_id, 'REJECTED', '[신청 반려] ' || v_event.name,
      '신청이 반려되었습니다. 사유: ' || coalesce(new.reject_reason, ''), '/my');
  elsif new.status = 'CANCELLED' and coalesce(new.reject_reason, '') <> '' and v_event.status <> 'CANCELLED' then
    perform public.notify(new.seller_id, 'CANCELLED', '[신청 취소] ' || v_event.name,
      '운영팀이 신청을 취소했습니다. 사유: ' || new.reject_reason, '/my');
  end if;
  return null;
end;
$$;
create constraint trigger applications_notify_status after update of status on public.applications
  deferrable initially deferred for each row when (old.status is distinct from new.status)
  execute function public.notify_application_status();

create or replace function public.notify_booth_moved() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_event text; v_from text; v_to text;
begin
  if public.is_seeding() or new.status not in ('PENDING', 'APPROVED') then return null; end if;
  select name into v_event from public.events where id = new.event_id;
  select number into v_from from public.booths where id = old.booth_id;
  select number into v_to from public.booths where id = new.booth_id;
  perform public.notify(new.seller_id, 'BOOTH_MOVED', '[부스 변경] ' || v_event,
    '배정 부스가 ' || coalesce(v_from, '') || ' → ' || coalesce(v_to, '') || '(으)로 바뀌었습니다.', '/my');
  return null;
end;
$$;
create trigger applications_notify_booth after update of booth_id on public.applications
  for each row when (old.booth_id is distinct from new.booth_id and old.status is not distinct from new.status)
  execute function public.notify_booth_moved();

-- ───────────────────────── 대기 자리 ─────────────────────────
-- 남은 자리 수 안쪽 순번이면서 아직 알림을 안 받은 대기자에게 1번만
create or replace function public.notify_waitlist_open(p_event_id text, p_category_id text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_event public.events;
  v_remaining int;
  r record;
begin
  select * into v_event from public.events where id = p_event_id;
  if v_event.id is null or v_event.status <> 'OPEN' then return; end if;
  select q.max_teams - public.quota_used(p_event_id, p_category_id) into v_remaining
  from public.event_quotas q where q.event_id = p_event_id and q.category_id = p_category_id;
  if coalesce(v_remaining, 0) <= 0 then return; end if;
  for r in
    select w.id, w.seller_id, c.name as cat
    from public.waitlist w join public.categories c on c.id = w.category_id
    where w.event_id = p_event_id and w.category_id = p_category_id
    order by w.created_at, w.id
    limit v_remaining
  loop
    perform public.notify(r.seller_id, 'WAITLIST_OPEN', '[자리 났어요] ' || v_event.name,
      '대기하던 ''' || r.cat || ''' 자리가 났습니다. 먼저 신청하는 분께 배정되니 서둘러 신청해 주세요.',
      '/event?id=' || p_event_id, 'wait:' || r.id);
  end loop;
end;
$$;

create or replace function public.notify_waitlist_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_seeding() then return null; end if;
  if tg_op = 'DELETE' then
    perform public.notify_waitlist_open(old.event_id, old.category_id);
  else
    perform public.notify_waitlist_open(new.event_id, new.category_id);
  end if;
  return null;
end;
$$;
create constraint trigger applications_notify_waitlist_ins after insert on public.applications
  deferrable initially deferred for each row execute function public.notify_waitlist_trigger();
create constraint trigger applications_notify_waitlist_upd after update of status on public.applications
  deferrable initially deferred for each row when (old.status is distinct from new.status)
  execute function public.notify_waitlist_trigger();
create constraint trigger waitlist_notify_del after delete on public.waitlist
  deferrable initially deferred for each row execute function public.notify_waitlist_trigger();

-- ───────────────────────── 서류 · 패널티 ─────────────────────────
create or replace function public.notify_doc_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_seeding() then return new; end if;
  if new.status = 'VERIFIED' then
    perform public.notify(new.seller_id, 'DOC_VERIFIED', '[서류 확인] ' || public.doc_label(new.kind), '운영팀이 서류를 확인했습니다.', '/my/docs');
  elsif new.status = 'REJECTED' then
    perform public.notify(new.seller_id, 'DOC_REJECTED', '[서류 반려] ' || public.doc_label(new.kind),
      '사유: ' || coalesce(new.review_note, '') || E'\n' || '내 서류에서 다시 올려 주세요.', '/my/docs');
  end if;
  return new;
end;
$$;
create trigger seller_documents_notify after update of status on public.seller_documents
  for each row when (old.status is distinct from new.status) execute function public.notify_doc_review();

create or replace function public.notify_penalty() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_seeding() then return new; end if;
  perform public.notify(new.seller_id, 'PENALTY', '[이용 안내] ' || public.penalty_label(new.type), new.memo, '/my');
  return new;
end;
$$;
create trigger penalty_records_notify after insert on public.penalty_records
  for each row execute function public.notify_penalty();

-- ───────────────────────── 긴급 공지 · 새 행사 ─────────────────────────
-- 공지 받는 셀러 (null = 전체). ops.eventNoticeRecipientIds 와 같음
create or replace function public.notice_recipient_ids(n public.notices) returns text[]
language plpgsql stable security definer set search_path = public as $$
declare v text[];
begin
  if n.recipient_ids is not null then return n.recipient_ids; end if;
  if n.scope = 'REGION' then
    select coalesce(array_agg(s.id order by s.id), '{}') into v from public.sellers s
    where cardinality(s.interest_regions) = 0 or n.region = any(s.interest_regions)
       or exists (select 1 from public.applications a join public.events e on e.id = a.event_id
                  where a.seller_id = s.id and a.status in ('PENDING', 'APPROVED')
                    and split_part(trim(e.region), ' ', 1) = n.region);
    return v;
  end if;
  if n.scope <> 'EVENT' or n.event_id is null then return null; end if;
  select coalesce(array_agg(distinct x), '{}') into v from (
    select a.seller_id as x from public.applications a
    where a.event_id = n.event_id
      and (case when n.audience = 'APPROVED' then a.status = 'APPROVED' else a.status in ('PENDING', 'APPROVED') end)
    union
    select w.seller_id from public.waitlist w where n.audience = 'ALL' and w.event_id = n.event_id
  ) t;
  return v;
end;
$$;

create or replace function public.notify_urgent_notice() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_ids text[];
begin
  if public.is_seeding() or not new.urgent then return new; end if;
  v_ids := public.notice_recipient_ids(new);
  insert into public.notifications (seller_id, kind, title, body, link)
  select s.id, 'URGENT_NOTICE', '[긴급 공지] ' || new.title, new.body, '/notices'
  from public.sellers s where v_ids is null or s.id = any(v_ids);
  return new;
end;
$$;
create trigger notices_notify_urgent after insert on public.notices
  for each row execute function public.notify_urgent_notice();

create or replace function public.notify_new_event_interest() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_region text := split_part(trim(new.region), ' ', 1);
begin
  if public.is_seeding() then return new; end if;
  if new.status = 'OPEN' and (tg_op = 'INSERT' or old.status is distinct from 'OPEN') then
    insert into public.notifications (seller_id, kind, title, body, link)
    select s.id, 'NEW_EVENT', '[새 행사] ' || new.name,
           '관심 지역(' || v_region || ')에 새 행사가 열렸어요. 신청 마감: ' || public.ko_date(new.apply_deadline),
           '/event?id=' || new.id
    from public.sellers s where v_region = any(s.interest_regions);
  end if;
  return new;
end;
$$;
create trigger events_notify_interest after insert or update of status on public.events
  for each row execute function public.notify_new_event_interest();

-- ───────────────────────── 셀러·운영자 함수 ─────────────────────────
create or replace function public.mark_notifications_read(p_seller_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_seller(p_seller_id) then perform public.fail(array['본인 알림만 읽음 처리할 수 있습니다.']); end if;
  update public.notifications set read_at = now() where seller_id = p_seller_id and read_at is null;
end;
$$;

create or replace function public.mark_notifications_sent(p_ids text[]) returns int
language plpgsql security definer set search_path = public as $$
declare v int;
begin
  perform public.require_admin();
  update public.notifications set sms = 'SENT', sent_at = now() where id = any(p_ids) and sms = 'QUEUED';
  get diagnostics v = row_count;
  return v;
end;
$$;

-- ───────────────────────── 시연 초기화 (알림 포함) ─────────────────────────
create or replace function public.reset_demo_data(p_db jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_demo() then perform public.fail(array['시연 모드에서만 초기화할 수 있습니다.']); end if;
  -- 적재 중에는 '새 행사' 자동 공지·서류 만료 검사를 하지 않음
  perform set_config('app.seeding', 'on', true);

  delete from public.notifications;
  delete from public.seller_documents;
  delete from public.admins;
  delete from public.notice_reads;
  delete from public.notices;
  delete from public.waitlist;
  delete from public.applications;
  delete from public.penalty_records;
  delete from public.booths;
  delete from public.event_quotas;
  delete from public.events;
  delete from public.sellers;
  delete from public.categories;

  insert into public.categories (id, name, emoji, zone, sort)
  select c ->> 'id', c ->> 'name', coalesce(c ->> 'emoji', ''), c ->> 'zone', o::int
  from jsonb_array_elements(p_db -> 'categories') with ordinality t(c, o);

  insert into public.events (
    id, name, region, venue, address, start_date, end_date, start_time, end_time, apply_deadline,
    description, status, floor_plan_sample, floor_plan_image_url, quota_count_mode, fee_note, created_at,
    guide, postponed_from, cancel_reason
  )
  select e ->> 'id', e ->> 'name', e ->> 'region', e ->> 'venue', e ->> 'address',
         (e ->> 'startDate')::date, (e ->> 'endDate')::date, e ->> 'startTime', e ->> 'endTime',
         (e ->> 'applyDeadline')::date, coalesce(e ->> 'description', ''), e ->> 'status',
         e #>> '{floorPlan,sample}', e #>> '{floorPlan,imageUrl}', e ->> 'quotaCountMode', e ->> 'feeNote',
         (e ->> 'createdAt')::timestamptz, e ->> 'guide', (e ->> 'postponedFrom')::date, e ->> 'cancelReason'
  from jsonb_array_elements(p_db -> 'events') e;

  insert into public.event_quotas (event_id, category_id, max_teams)
  select e ->> 'id', q ->> 'categoryId', (q ->> 'maxTeams')::int
  from jsonb_array_elements(p_db -> 'events') e, jsonb_array_elements(e -> 'quotas') q;

  insert into public.booths (id, event_id, number, zone, x, y, w, h, has_power, vehicle_access, memo, blocked)
  select b ->> 'id', b ->> 'eventId', b ->> 'number', b ->> 'zone', (b ->> 'x')::float8, (b ->> 'y')::float8,
         (b ->> 'w')::float8, (b ->> 'h')::float8, (b ->> 'hasPower')::boolean, (b ->> 'vehicleAccess')::boolean,
         b ->> 'memo', (b ->> 'blocked')::boolean
  from jsonb_array_elements(p_db -> 'booths') b;

  insert into public.sellers (
    id, owner_name, business_name, business_number, phone, default_category_id, vehicle_no,
    warning_count, no_show_count, restricted, restricted_until, created_at, interest_regions
  )
  select s ->> 'id', s ->> 'ownerName', s ->> 'businessName', s ->> 'businessNumber', s ->> 'phone',
         s ->> 'defaultCategoryId', s ->> 'vehicleNo', (s #>> '{penalty,warningCount}')::int,
         (s #>> '{penalty,noShowCount}')::int, (s #>> '{penalty,restricted}')::boolean,
         (s #>> '{penalty,restrictedUntil}')::date, (s ->> 'createdAt')::timestamptz,
         array(select jsonb_array_elements_text(coalesce(s -> 'interestRegions', '[]')))
  from jsonb_array_elements(p_db -> 'sellers') s;

  -- 이력은 최신순 배열 → 오래된 것부터 created_at을 부여
  insert into public.penalty_records (id, seller_id, type, date, event_id, memo, created_at)
  select h ->> 'id', s ->> 'id', h ->> 'type', (h ->> 'date')::date, h ->> 'eventId', h ->> 'memo',
         (h ->> 'date')::timestamptz + make_interval(secs => -o)
  from jsonb_array_elements(p_db -> 'sellers') s, jsonb_array_elements(s #> '{penalty,history}') with ordinality t(h, o);

  insert into public.applications (
    id, event_id, booth_id, seller_id, category_id, business_name, menus, vehicle_memo,
    doc_business_license, doc_health_cert, doc_insurance, doc_vehicle_reg,
    status, reject_reason, admin_memo, created_at, decided_at, guide_ack_at, attendance, checked_in_at
  )
  select a ->> 'id', a ->> 'eventId', nullif(a ->> 'boothId', ''), a ->> 'sellerId', a ->> 'categoryId', a ->> 'businessName',
         array(select jsonb_array_elements_text(a -> 'menus')), a ->> 'vehicleMemo',
         (a #>> '{docs,businessLicense}')::boolean, (a #>> '{docs,healthCert}')::boolean,
         (a #>> '{docs,insurance}')::boolean, (a #>> '{docs,vehicleReg}')::boolean,
         a ->> 'status', a ->> 'rejectReason', a ->> 'adminMemo',
         (a ->> 'createdAt')::timestamptz, (a ->> 'decidedAt')::timestamptz,
         (a ->> 'guideAckAt')::timestamptz, a ->> 'attendance', (a ->> 'checkedInAt')::timestamptz
  from jsonb_array_elements(p_db -> 'applications') a;

  -- 신청 트리거가 대기 등록을 지우지 않도록 신청 적재 뒤에 넣음
  insert into public.waitlist (id, event_id, category_id, seller_id, created_at)
  select w ->> 'id', w ->> 'eventId', w ->> 'categoryId', w ->> 'sellerId', (w ->> 'createdAt')::timestamptz
  from jsonb_array_elements(coalesce(p_db -> 'waitlist', '[]')) w;

  insert into public.notices (id, title, body, scope, region, event_id, audience, pinned, urgent, recipient_ids, expires_at, created_at, author)
  select n ->> 'id', n ->> 'title', n ->> 'body', n ->> 'scope', n ->> 'region', n ->> 'eventId', n ->> 'audience',
         (n ->> 'pinned')::boolean, (n ->> 'urgent')::boolean,
         case when jsonb_typeof(n -> 'recipientIds') = 'array' then array(select jsonb_array_elements_text(n -> 'recipientIds')) end,
         (n ->> 'expiresAt')::date, (n ->> 'createdAt')::timestamptz, n ->> 'author'
  from jsonb_array_elements(coalesce(p_db -> 'notices', '[]')) n;

  insert into public.notice_reads (notice_id, seller_id, read_at)
  select r ->> 'noticeId', r ->> 'sellerId', (r ->> 'readAt')::timestamptz
  from jsonb_array_elements(coalesce(p_db -> 'noticeReads', '[]')) r;

  insert into public.admins (id, name, role, regions, phone, sort)
  select a ->> 'id', a ->> 'name', a ->> 'role', array(select jsonb_array_elements_text(coalesce(a -> 'regions', '[]'))),
         coalesce(a ->> 'phone', ''), o::int
  from jsonb_array_elements(coalesce(p_db -> 'admins', '[]')) with ordinality t(a, o);

  insert into public.seller_documents (id, seller_id, kind, file_name, file_path, expires_at, status, review_note, uploaded_at, reviewed_at)
  select d ->> 'id', d ->> 'sellerId', d ->> 'kind', d ->> 'fileName', nullif(d ->> 'fileUrl', ''), (d ->> 'expiresAt')::date,
         d ->> 'status', d ->> 'reviewNote', (d ->> 'uploadedAt')::timestamptz, (d ->> 'reviewedAt')::timestamptz
  from jsonb_array_elements(coalesce(p_db -> 'documents', '[]')) d;

  insert into public.notifications (id, seller_id, kind, title, body, link, ref, created_at, read_at, sms, sent_at)
  select m ->> 'id', m ->> 'sellerId', m ->> 'kind', m ->> 'title', m ->> 'body', m ->> 'link', m ->> 'ref',
         (m ->> 'createdAt')::timestamptz, (m ->> 'readAt')::timestamptz, m ->> 'sms', (m ->> 'sentAt')::timestamptz
  from jsonb_array_elements(coalesce(p_db -> 'notifications', '[]')) m;
end;
$$;

-- ───────────────────────── 권한 · RLS ─────────────────────────
alter table public.notifications enable row level security;
-- MVP: 전체 스냅샷을 읽으므로 공개. 운영 전환 시 본인/운영자만 읽도록 좁힐 것
create policy "read notifications" on public.notifications for select using (true);
grant select on public.notifications to anon, authenticated;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.app_today(), public.is_demo(), public.is_admin(), public.is_seller(text),
  public.submit_application(text, text, text, text, text, text[], text, jsonb),
  public.cancel_my_application(text, text),
  public.approve_application(text, text), public.reject_application(text, text),
  public.cancel_application(text, text), public.reassign_booth(text, text),
  public.save_event(jsonb, jsonb), public.delete_event(text),
  public.add_penalty(text, text, text, text), public.reset_demo_data(jsonb),
  public.join_waitlist(text, text, text), public.leave_waitlist(text, text),
  public.ack_guide(text, text), public.set_attendance(text, boolean), public.mark_no_shows(text),
  public.save_notice(jsonb), public.delete_notice(text), public.mark_notice_read(text, text),
  public.reschedule_event(text, date, date, date, text), public.cancel_event(text, text),
  public.set_interest_regions(text, text[]),
  public.add_seller_document(text, text, text, text, date, bigint),
  public.review_seller_document(text, text, text),
  public.mark_notifications_read(text), public.mark_notifications_sent(text[])
to anon, authenticated;

alter publication supabase_realtime add table public.notifications;
