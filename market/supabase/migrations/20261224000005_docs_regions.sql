-- 2단계: 서류 보관함 · 지역 담당자 · 관심 지역 알림
-- 규칙은 src/lib/domain/docs.ts, rules.expiredDocsForEvent, ops.newEventNotice 와 같습니다.

-- ───────────────────────── 스키마 ─────────────────────────
alter table public.sellers add column if not exists interest_regions text[] not null default '{}';
alter table public.notices add column if not exists author text;

create table public.admins (
  id text primary key,
  name text not null,
  role text not null check (role in ('HQ', 'REGION')),
  regions text[] not null default '{}',
  phone text not null default '',
  sort int not null default 0
);

create table public.seller_documents (
  id text primary key default ('d-' || gen_random_uuid()),
  seller_id text not null references public.sellers (id) on delete cascade,
  kind text not null check (kind in ('businessLicense', 'healthCert', 'insurance', 'vehicleReg')),
  file_name text not null,
  file_path text,
  expires_at date,
  status text not null default 'PENDING' check (status in ('PENDING', 'VERIFIED', 'REJECTED')),
  review_note text,
  uploaded_at timestamptz not null default clock_timestamp(),
  reviewed_at timestamptz
);
create index seller_documents_seller_idx on public.seller_documents (seller_id, kind, uploaded_at desc);

create or replace function public.doc_label(k text) returns text
language sql immutable as $$
  select case k when 'businessLicense' then '사업자등록증' when 'healthCert' then '보건증(위생교육 이수증)'
                when 'insurance' then '영업배상책임보험' else '차량등록증·푸드트럭 영업신고증' end;
$$;

-- ───────────────────────── 관심 지역 ─────────────────────────
create or replace function public.set_interest_regions(p_seller_id text, p_regions text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_seller(p_seller_id) then perform public.fail(array['본인 계정만 바꿀 수 있습니다.']); end if;
  update public.sellers
     set interest_regions = array(select distinct trim(r) from unnest(coalesce(p_regions, '{}')) r where trim(r) <> '' order by 1)
   where id = p_seller_id;
  if not found then perform public.fail(array['셀러를 찾을 수 없습니다.']); end if;
end;
$$;

-- 처음 모집을 시작하는 행사 → 지역 관심 셀러에게 자동 공지 (시연 데이터 적재 중에는 제외)
create or replace function public.notify_new_event() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_region text := split_part(trim(new.region), ' ', 1);
begin
  if coalesce(current_setting('app.seeding', true), '') = 'on' then return new; end if;
  if new.status = 'OPEN' and (tg_op = 'INSERT' or old.status is distinct from 'OPEN') then
    insert into public.notices (title, body, scope, region, event_id, audience, expires_at, author)
    values (
      '[새 행사] ' || new.name,
      new.region || ' 지역에 새 행사가 열렸어요.' || E'\n\n'
        || '▶ 일시: ' || public.event_period(new) || E'\n'
        || '▶ 장소: ' || new.venue || E'\n'
        || '▶ 신청 마감: ' || public.ko_date(new.apply_deadline) || E'\n\n'
        || '행사 보드에서 도면을 보고 바로 신청하세요.',
      case when v_region = '' then 'ALL' else 'REGION' end, nullif(v_region, ''), new.id, 'ALL', new.apply_deadline, '자동 알림'
    );
  end if;
  return new;
end;
$$;
create trigger events_notify_new after insert or update of status on public.events
  for each row execute function public.notify_new_event();

-- ───────────────────────── 서류 보관함 ─────────────────────────
create or replace function public.add_seller_document(
  p_seller_id text, p_kind text, p_file_name text, p_file_path text, p_expires_at date, p_size bigint default null
) returns public.seller_documents
language plpgsql security definer set search_path = public as $$
declare
  v_errors text[] := '{}';
  v_row public.seller_documents;
begin
  if not public.is_seller(p_seller_id) then perform public.fail(array['본인 계정으로만 서류를 올릴 수 있습니다.']); end if;
  if not exists (select 1 from public.sellers where id = p_seller_id) then perform public.fail(array['셀러를 찾을 수 없습니다.']); end if;
  if p_kind is null or p_kind not in ('businessLicense', 'healthCert', 'insurance', 'vehicleReg') then
    v_errors := v_errors || '서류 종류를 선택해 주세요.'::text;
  end if;
  if trim(coalesce(p_file_name, '')) = '' then v_errors := v_errors || '파일을 선택해 주세요.'::text; end if;
  if p_size is not null and p_size > 2097152 then v_errors := v_errors || '파일이 너무 큽니다 (최대 2MB).'::text; end if;
  if p_kind in ('healthCert', 'insurance') and p_expires_at is null then
    v_errors := v_errors || ('''' || public.doc_label(p_kind) || '''는 유효기간을 입력해 주세요.');
  end if;
  if p_expires_at is not null and p_expires_at < public.app_today() then
    v_errors := v_errors || '이미 유효기간이 지난 서류입니다.'::text;
  end if;
  perform public.fail(v_errors);
  insert into public.seller_documents (seller_id, kind, file_name, file_path, expires_at)
  values (p_seller_id, p_kind, trim(p_file_name), p_file_path, p_expires_at)
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.review_seller_document(p_document_id text, p_status text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  if not exists (select 1 from public.seller_documents where id = p_document_id) then
    perform public.fail(array['서류를 찾을 수 없습니다.']);
  end if;
  if p_status not in ('VERIFIED', 'REJECTED') then perform public.fail(array['확인 완료 또는 반려만 선택할 수 있습니다.']); end if;
  if p_status = 'REJECTED' and trim(coalesce(p_note, '')) = '' then perform public.fail(array['반려 사유를 입력해 주세요.']); end if;
  update public.seller_documents
     set status = p_status, review_note = nullif(trim(coalesce(p_note, '')), ''), reviewed_at = now()
   where id = p_document_id;
end;
$$;

-- 신청 시: 필수 서류 중 보관함의 최신 서류(반려 제외)가 행사 마지막 날 전에 만료되면 차단
create or replace function public.check_docs_on_application() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_zone text;
  v_end date;
  v_errors text[] := '{}';
  r record;
begin
  if coalesce(current_setting('app.seeding', true), '') = 'on' then return new; end if;
  select zone into v_zone from public.categories where id = new.category_id;
  select end_date into v_end from public.events where id = new.event_id;
  for r in
    select k.kind, (
      select d.expires_at from public.seller_documents d
      where d.seller_id = new.seller_id and d.kind = k.kind and d.status <> 'REJECTED'
      order by d.uploaded_at desc, d.id desc limit 1
    ) as expires_at
    from unnest(case when v_zone = 'FOOD_TRUCK'
                     then array['businessLicense', 'insurance', 'healthCert', 'vehicleReg']
                     else array['businessLicense', 'insurance'] end) with ordinality k(kind, o)
    order by k.o
  loop
    if r.expires_at is not null and r.expires_at < v_end then
      v_errors := v_errors || ('''' || public.doc_label(r.kind) || ''' 유효기간(' || r.expires_at || ')이 행사 마지막 날('
        || v_end || ')보다 먼저 끝납니다. 내 서류에서 새 서류를 올려 주세요.');
    end if;
  end loop;
  perform public.fail(v_errors);
  return new;
end;
$$;
create trigger applications_check_docs before insert on public.applications
  for each row execute function public.check_docs_on_application();

-- ───────────────────────── 공지 작성자 · 시연 초기화 (새 컬럼/테이블 반영) ─────────────────────────
create or replace function public.save_notice(p_notice jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_scope text := coalesce(p_notice ->> 'scope', 'ALL');
  v_errors text[] := '{}';
begin
  perform public.require_admin();
  if trim(coalesce(p_notice ->> 'title', '')) = '' then v_errors := v_errors || '공지 제목을 입력해 주세요.'::text; end if;
  if trim(coalesce(p_notice ->> 'body', '')) = '' then v_errors := v_errors || '공지 내용을 입력해 주세요.'::text; end if;
  if v_scope = 'REGION' and trim(coalesce(p_notice ->> 'region', '')) = '' then
    v_errors := v_errors || '공지할 지역을 선택해 주세요.'::text;
  end if;
  if v_scope = 'EVENT' and not exists (select 1 from public.events where id = p_notice ->> 'eventId') then
    v_errors := v_errors || '공지할 행사를 선택해 주세요.'::text;
  end if;
  perform public.fail(v_errors);

  insert into public.notices (id, title, body, scope, region, event_id, audience, pinned, urgent, recipient_ids, expires_at, created_at, author)
  values (
    p_notice ->> 'id', trim(p_notice ->> 'title'), trim(p_notice ->> 'body'), v_scope,
    case when v_scope = 'REGION' then trim(p_notice ->> 'region') end,
    case when v_scope = 'EVENT' then p_notice ->> 'eventId' end,
    case when v_scope = 'EVENT' then coalesce(p_notice ->> 'audience', 'ALL') else 'ALL' end,
    coalesce((p_notice ->> 'pinned')::boolean, false), coalesce((p_notice ->> 'urgent')::boolean, false),
    case when jsonb_typeof(p_notice -> 'recipientIds') = 'array'
         then array(select jsonb_array_elements_text(p_notice -> 'recipientIds')) end,
    nullif(p_notice ->> 'expiresAt', '')::date,
    coalesce((p_notice ->> 'createdAt')::timestamptz, now()),
    nullif(trim(coalesce(p_notice ->> 'author', '')), '')
  )
  on conflict (id) do update set
    title = excluded.title, body = excluded.body, scope = excluded.scope, region = excluded.region,
    event_id = excluded.event_id, audience = excluded.audience, pinned = excluded.pinned, urgent = excluded.urgent,
    recipient_ids = excluded.recipient_ids, expires_at = excluded.expires_at, author = excluded.author;
end;
$$;

create or replace function public.reset_demo_data(p_db jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_demo() then perform public.fail(array['시연 모드에서만 초기화할 수 있습니다.']); end if;
  -- 적재 중에는 '새 행사' 자동 공지·서류 만료 검사를 하지 않음
  perform set_config('app.seeding', 'on', true);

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
end;
$$;

-- ───────────────────────── 권한 · RLS ─────────────────────────
alter table public.admins enable row level security;
alter table public.seller_documents enable row level security;
create policy "read admins" on public.admins for select using (true);
-- MVP: 전체 스냅샷을 읽으므로 공개. 운영 전환 시 본인/운영자만 읽도록 좁힐 것 (파일 자체는 비공개 버킷)
create policy "read seller_documents" on public.seller_documents for select using (true);
grant select on public.admins, public.seller_documents to anon, authenticated;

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
  public.review_seller_document(text, text, text)
to anon, authenticated;

alter publication supabase_realtime add table public.admins, public.seller_documents;
