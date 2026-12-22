-- 운영 기능: 공지사항 · 대기 등록 · 확정 안내 확인 · 당일 체크인/노쇼 · 일정 변경/행사 취소
-- 규칙은 src/lib/domain/ops.ts (로컬 저장소용)와 같습니다.

-- ───────────────────────── 스키마 ─────────────────────────
alter table public.events drop constraint if exists events_status_check;
alter table public.events add constraint events_status_check check (status in ('DRAFT', 'OPEN', 'CLOSED', 'CANCELLED'));
alter table public.events
  add column if not exists guide text,
  add column if not exists postponed_from date,
  add column if not exists cancel_reason text;

alter table public.applications
  add column if not exists guide_ack_at timestamptz,
  add column if not exists attendance text check (attendance in ('CHECKED_IN', 'NO_SHOW')),
  add column if not exists checked_in_at timestamptz;

create table public.waitlist (
  id text primary key default ('w-' || gen_random_uuid()),
  event_id text not null references public.events (id) on delete cascade,
  category_id text not null references public.categories (id),
  seller_id text not null references public.sellers (id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  unique (seller_id, event_id)
);
create index waitlist_event_category_idx on public.waitlist (event_id, category_id, created_at);

create table public.notices (
  id text primary key default ('n-' || gen_random_uuid()),
  title text not null check (length(trim(title)) > 0),
  body text not null check (length(trim(body)) > 0),
  scope text not null check (scope in ('ALL', 'REGION', 'EVENT')),
  region text,
  event_id text references public.events (id) on delete cascade,
  audience text not null default 'ALL' check (audience in ('ALL', 'APPLICANTS', 'APPROVED')),
  pinned boolean not null default false,
  urgent boolean not null default false,
  recipient_ids text[],
  expires_at date,
  created_at timestamptz not null default clock_timestamp()
);

create table public.notice_reads (
  notice_id text not null references public.notices (id) on delete cascade,
  seller_id text not null references public.sellers (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (notice_id, seller_id)
);

create or replace function public.event_period(e public.events) returns text
language sql immutable as $$
  select case when e.start_date = e.end_date then public.ko_date(e.start_date)
              else public.ko_date(e.start_date) || ' ~ ' || public.ko_date(e.end_date) end
         || ' ' || e.start_time || '~' || e.end_time;
$$;

-- ───────────────────────── 대기 등록 ─────────────────────────
create or replace function public.join_waitlist(p_seller_id text, p_event_id text, p_category_id text)
returns public.waitlist
language plpgsql security definer set search_path = public as $$
declare
  v_event public.events;
  v_seller public.sellers;
  v_cat public.categories;
  v_max int;
  v_errors text[] := '{}';
  v_conflict record;
  v_today date := public.app_today();
  v_row public.waitlist;
begin
  if not public.is_seller(p_seller_id) then
    perform public.fail(array['본인 계정으로만 대기 등록할 수 있습니다.']);
  end if;
  select * into v_event from public.events where id = p_event_id for update;
  if not found then perform public.fail(array['행사를 찾을 수 없습니다.']); end if;
  select * into v_seller from public.sellers where id = p_seller_id;
  if not found then perform public.fail(array['셀러 정보를 찾을 수 없습니다.']); end if;
  select * into v_cat from public.categories where id = p_category_id;

  if v_event.status <> 'OPEN' then
    v_errors := v_errors || '현재 모집 중인 행사가 아닙니다.'::text;
  elsif v_today > v_event.apply_deadline then
    v_errors := v_errors || ('신청 마감일(' || v_event.apply_deadline || ')이 지났습니다.');
  end if;
  if v_seller.restricted and (v_seller.restricted_until is null or v_seller.restricted_until >= v_today) then
    v_errors := v_errors || ('노쇼/경고 누적으로 '
      || coalesce(v_seller.restricted_until::text || '까지 ', '')
      || '입점 신청이 제한된 계정입니다. 운영팀에 문의해 주세요.');
  end if;
  select max_teams into v_max from public.event_quotas where event_id = p_event_id and category_id = p_category_id;
  if v_max is null or v_cat.id is null then
    v_errors := v_errors || '이 행사에서 모집하지 않는 업종입니다.'::text;
  end if;
  select a.event_id, a.status, e.name into v_conflict
  from public.applications a join public.events e on e.id = a.event_id
  where a.seller_id in (select public.same_business_seller_ids(p_seller_id))
    and a.status in ('PENDING', 'APPROVED')
    and e.start_date <= v_event.end_date and v_event.start_date <= e.end_date
  order by (a.event_id = p_event_id) desc, a.created_at
  limit 1;
  if found then
    if v_conflict.event_id = p_event_id then
      v_errors := v_errors || '이미 이 행사에 신청한 내역이 있습니다.'::text;
    else
      v_errors := v_errors || ('같은 날짜에 이미 ''' || v_conflict.name || '''에 신청(' || public.status_label(v_conflict.status)
        || ')되어 있습니다. 1인 1일 1행사 원칙에 따라 중복 신청할 수 없습니다.');
    end if;
  end if;
  if cardinality(v_errors) = 0 and public.quota_used(p_event_id, p_category_id) < v_max then
    v_errors := v_errors || '아직 자리가 있는 업종입니다. 바로 신청해 주세요.'::text;
  end if;
  if exists (select 1 from public.waitlist where event_id = p_event_id and seller_id = p_seller_id) then
    v_errors := v_errors || '이 행사에 이미 대기 등록되어 있습니다.'::text;
  end if;
  perform public.fail(v_errors);

  insert into public.waitlist (event_id, category_id, seller_id) values (p_event_id, p_category_id, p_seller_id)
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.leave_waitlist(p_entry_id text, p_seller_id text) returns void
language plpgsql security definer set search_path = public as $$
declare v_row public.waitlist;
begin
  select * into v_row from public.waitlist where id = p_entry_id for update;
  if not found then perform public.fail(array['대기 등록 내역을 찾을 수 없습니다.']); end if;
  if v_row.seller_id <> p_seller_id or not public.is_seller(p_seller_id) then
    perform public.fail(array['본인 대기 등록만 취소할 수 있습니다.']);
  end if;
  delete from public.waitlist where id = p_entry_id;
end;
$$;

-- 신청이 들어가면 같은 사업자의 겹치는 날짜 행사 대기 등록은 정리
create or replace function public.clear_waitlist_on_application() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.waitlist w
  using public.events e, public.events ne
  where ne.id = new.event_id and e.id = w.event_id
    and w.seller_id in (select public.same_business_seller_ids(new.seller_id))
    and e.start_date <= ne.end_date and ne.start_date <= e.end_date;
  return new;
end;
$$;
create trigger applications_clear_waitlist after insert on public.applications
  for each row execute function public.clear_waitlist_on_application();

-- ───────────────────────── 확정 안내 · 체크인 ─────────────────────────
create or replace function public.ack_guide(p_application_id text, p_seller_id text) returns void
language plpgsql security definer set search_path = public as $$
declare v_app public.applications;
begin
  select * into v_app from public.applications where id = p_application_id for update;
  if not found then perform public.fail(array['신청 내역을 찾을 수 없습니다.']); end if;
  if v_app.seller_id <> p_seller_id or not public.is_seller(p_seller_id) then
    perform public.fail(array['본인 신청만 확인할 수 있습니다.']);
  end if;
  if v_app.status <> 'APPROVED' then perform public.fail(array['입점 확정된 신청만 안내문을 확인할 수 있습니다.']); end if;
  update public.applications set guide_ack_at = coalesce(guide_ack_at, now()) where id = p_application_id;
end;
$$;

create or replace function public.set_attendance(p_application_id text, p_checked_in boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_app public.applications;
  v_start date;
begin
  perform public.require_admin();
  select * into v_app from public.applications where id = p_application_id for update;
  if not found then perform public.fail(array['신청 내역을 찾을 수 없습니다.']); end if;
  if v_app.status <> 'APPROVED' then perform public.fail(array['입점 확정된 신청만 체크인할 수 있습니다.']); end if;
  if v_app.attendance = 'NO_SHOW' then
    perform public.fail(array['이미 노쇼 처리된 신청입니다. 패널티 관리에서 확인해 주세요.']);
  end if;
  select start_date into v_start from public.events where id = v_app.event_id;
  if public.app_today() < v_start then perform public.fail(array['행사 당일부터 체크인할 수 있습니다.']); end if;
  update public.applications
     set attendance = case when p_checked_in then 'CHECKED_IN' end,
         checked_in_at = case when p_checked_in then now() end
   where id = p_application_id;
end;
$$;

create or replace function public.mark_no_shows(p_event_id text) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_event public.events;
  r record;
  v_count int := 0;
begin
  perform public.require_admin();
  select * into v_event from public.events where id = p_event_id for update;
  if not found then perform public.fail(array['행사를 찾을 수 없습니다.']); end if;
  if public.app_today() < v_event.start_date then perform public.fail(array['행사 당일부터 노쇼 처리할 수 있습니다.']); end if;
  for r in
    select id, seller_id from public.applications
    where event_id = p_event_id and status = 'APPROVED' and attendance is null
    order by created_at, id for update
  loop
    update public.applications set attendance = 'NO_SHOW' where id = r.id;
    perform public.add_penalty(r.seller_id, 'NO_SHOW', v_event.name || ' 무단 불참 (체크인 없음)', p_event_id);
    v_count := v_count + 1;
  end loop;
  if v_count = 0 then perform public.fail(array['노쇼 처리할 셀러가 없습니다. (모두 체크인 완료)']); end if;
  return v_count;
end;
$$;

-- ───────────────────────── 공지 ─────────────────────────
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

  insert into public.notices (id, title, body, scope, region, event_id, audience, pinned, urgent, recipient_ids, expires_at, created_at)
  values (
    p_notice ->> 'id', trim(p_notice ->> 'title'), trim(p_notice ->> 'body'), v_scope,
    case when v_scope = 'REGION' then trim(p_notice ->> 'region') end,
    case when v_scope = 'EVENT' then p_notice ->> 'eventId' end,
    case when v_scope = 'EVENT' then coalesce(p_notice ->> 'audience', 'ALL') else 'ALL' end,
    coalesce((p_notice ->> 'pinned')::boolean, false), coalesce((p_notice ->> 'urgent')::boolean, false),
    case when jsonb_typeof(p_notice -> 'recipientIds') = 'array'
         then array(select jsonb_array_elements_text(p_notice -> 'recipientIds')) end,
    nullif(p_notice ->> 'expiresAt', '')::date,
    coalesce((p_notice ->> 'createdAt')::timestamptz, now())
  )
  on conflict (id) do update set
    title = excluded.title, body = excluded.body, scope = excluded.scope, region = excluded.region,
    event_id = excluded.event_id, audience = excluded.audience, pinned = excluded.pinned, urgent = excluded.urgent,
    recipient_ids = excluded.recipient_ids, expires_at = excluded.expires_at;
end;
$$;

create or replace function public.delete_notice(p_notice_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  delete from public.notices where id = p_notice_id;
end;
$$;

create or replace function public.mark_notice_read(p_notice_id text, p_seller_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_seller(p_seller_id) then perform public.fail(array['본인 계정으로만 확인할 수 있습니다.']); end if;
  if not exists (select 1 from public.notices where id = p_notice_id) then
    perform public.fail(array['공지를 찾을 수 없습니다.']);
  end if;
  insert into public.notice_reads (notice_id, seller_id) values (p_notice_id, p_seller_id)
  on conflict do nothing;
end;
$$;

-- ───────────────────────── 일정 변경 · 행사 취소 ─────────────────────────
-- 반환: 새 날짜에서 같은 사업자의 다른 신청과 겹치게 된 이 행사 신청 id
create or replace function public.reschedule_event(
  p_event_id text, p_start_date date, p_end_date date, p_apply_deadline date, p_reason text
) returns text[]
language plpgsql security definer set search_path = public as $$
declare
  v_event public.events;
  v_next public.events;
  v_errors text[] := '{}';
  v_conflicts text[];
begin
  perform public.require_admin();
  select * into v_event from public.events where id = p_event_id for update;
  if not found then perform public.fail(array['행사를 찾을 수 없습니다.']); end if;
  if v_event.status = 'CANCELLED' then v_errors := v_errors || '취소된 행사는 일정을 바꿀 수 없습니다.'::text; end if;
  if p_start_date is null or p_end_date is null then
    v_errors := v_errors || '새 행사 날짜를 입력해 주세요.'::text;
  elsif p_end_date < p_start_date then
    v_errors := v_errors || '종료일이 시작일보다 빠릅니다.'::text;
  end if;
  if p_apply_deadline is not null and p_start_date is not null and p_apply_deadline > p_start_date then
    v_errors := v_errors || '신청 마감일은 행사 시작일 이전이어야 합니다.'::text;
  end if;
  if v_event.start_date = p_start_date and v_event.end_date = p_end_date then
    v_errors := v_errors || '기존 일정과 같습니다.'::text;
  end if;
  if trim(coalesce(p_reason, '')) = '' then v_errors := v_errors || '변경 사유를 입력해 주세요.'::text; end if;
  perform public.fail(v_errors);

  select coalesce(array_agg(a.id order by a.id), '{}') into v_conflicts
  from public.applications a
  where a.event_id = p_event_id and a.status in ('PENDING', 'APPROVED')
    and exists (
      select 1 from public.applications o join public.events e on e.id = o.event_id
      where o.event_id <> p_event_id and o.status in ('PENDING', 'APPROVED')
        and o.seller_id in (select public.same_business_seller_ids(a.seller_id))
        and e.start_date <= p_end_date and p_start_date <= e.end_date
    );

  v_next := v_event;
  v_next.start_date := p_start_date;
  v_next.end_date := p_end_date;
  update public.events
     set postponed_from = coalesce(postponed_from, start_date), start_date = p_start_date, end_date = p_end_date,
         apply_deadline = coalesce(p_apply_deadline, apply_deadline)
   where id = p_event_id;

  insert into public.notices (title, body, scope, event_id, audience, urgent)
  values (
    '[일정 변경] ' || v_event.name,
    v_event.name || ' 일정이 변경되었습니다.' || E'\n\n'
      || '▶ 기존: ' || public.event_period(v_event) || E'\n'
      || '▶ 변경: ' || public.event_period(v_next) || E'\n'
      || '▶ 사유: ' || trim(p_reason) || E'\n\n'
      || '기존 신청과 배정 부스는 그대로 유지됩니다.' || E'\n'
      || '변경된 날짜에 참여가 어려우면 ''내 신청''에서 취소하거나 운영팀에 알려 주세요.',
    'EVENT', p_event_id, 'ALL', true
  );
  return v_conflicts;
end;
$$;

create or replace function public.cancel_event(p_event_id text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_event public.events;
  v_recipients text[];
begin
  perform public.require_admin();
  select * into v_event from public.events where id = p_event_id for update;
  if not found then perform public.fail(array['행사를 찾을 수 없습니다.']); end if;
  if v_event.status = 'CANCELLED' then perform public.fail(array['이미 취소된 행사입니다.']); end if;
  if trim(coalesce(p_reason, '')) = '' then perform public.fail(array['취소 사유를 입력해 주세요.']); end if;

  select coalesce(array_agg(distinct seller_id), '{}') into v_recipients from (
    select seller_id from public.applications where event_id = p_event_id and status in ('PENDING', 'APPROVED')
    union select seller_id from public.waitlist where event_id = p_event_id
  ) t;

  update public.applications
     set status = 'CANCELLED', reject_reason = '행사 취소: ' || trim(p_reason), decided_at = now()
   where event_id = p_event_id and status in ('PENDING', 'APPROVED');
  delete from public.waitlist where event_id = p_event_id;
  update public.events set status = 'CANCELLED', cancel_reason = trim(p_reason) where id = p_event_id;

  insert into public.notices (title, body, scope, event_id, audience, urgent, recipient_ids)
  values (
    '[행사 취소] ' || v_event.name,
    public.ko_date(v_event.start_date) || ' ' || v_event.name || ' 행사가 취소되었습니다.' || E'\n\n'
      || '▶ 사유: ' || trim(p_reason) || E'\n\n'
      || '해당 행사 신청은 모두 취소 처리되었으며 패널티는 없습니다.' || E'\n'
      || '이용료를 미리 보내신 경우 운영팀이 개별 연락드립니다.',
    'EVENT', p_event_id, 'ALL', true, v_recipients
  );
end;
$$;

-- ───────────────────────── 행사 저장 · 시연 초기화 (새 컬럼/테이블 반영) ─────────────────────────
create or replace function public.save_event(p_event jsonb, p_booths jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_id text := p_event ->> 'id';
  v_errors text[] := '{}';
  v_dups text;
  r record;
begin
  perform public.require_admin();
  perform 1 from public.events where id = v_id for update;

  if trim(coalesce(p_event ->> 'name', '')) = '' then v_errors := v_errors || '행사명을 입력해 주세요.'::text; end if;
  if trim(coalesce(p_event ->> 'venue', '')) = '' then v_errors := v_errors || '장소를 입력해 주세요.'::text; end if;
  if coalesce(p_event ->> 'startDate', '') = '' or coalesce(p_event ->> 'endDate', '') = '' then
    v_errors := v_errors || '행사 날짜를 입력해 주세요.'::text;
  elsif (p_event ->> 'endDate') < (p_event ->> 'startDate') then
    v_errors := v_errors || '종료일이 시작일보다 빠릅니다.'::text;
  end if;
  if coalesce(p_event ->> 'applyDeadline', '') <> '' and coalesce(p_event ->> 'startDate', '') <> ''
     and (p_event ->> 'applyDeadline') > (p_event ->> 'startDate') then
    v_errors := v_errors || '신청 마감일은 행사 시작일 이전이어야 합니다.'::text;
  end if;
  if jsonb_array_length(coalesce(p_event -> 'quotas', '[]')) = 0 then
    v_errors := v_errors || '업종 쿼터를 1개 이상 설정해 주세요.'::text;
  end if;
  if exists (select 1 from jsonb_array_elements(coalesce(p_event -> 'quotas', '[]')) q where (q ->> 'maxTeams')::int < 1) then
    v_errors := v_errors || '업종별 최대 팀 수는 1 이상이어야 합니다.'::text;
  end if;
  if exists (select 1 from jsonb_array_elements(p_booths) b where trim(coalesce(b ->> 'number', '')) = '') then
    v_errors := v_errors || '부스 번호가 비어 있는 부스가 있습니다.'::text;
  end if;
  select string_agg(n, ', ') into v_dups from (
    select trim(b ->> 'number') n from jsonb_array_elements(p_booths) b
    where trim(coalesce(b ->> 'number', '')) <> ''
    group by 1 having count(*) > 1 order by 1
  ) d;
  if v_dups is not null then v_errors := v_errors || ('부스 번호가 중복됩니다: ' || v_dups); end if;

  -- 신청이 걸린 부스는 삭제/구역 변경 불가
  for r in
    select a.business_name, bo.number, bo.id as booth_id, c.zone as cat_zone, nb.zone as new_zone, nb.id is null as removed
    from public.applications a
    join public.booths bo on bo.id = a.booth_id
    join public.categories c on c.id = a.category_id
    left join lateral (
      select b ->> 'id' as id, b ->> 'zone' as zone from jsonb_array_elements(p_booths) b where b ->> 'id' = bo.id
    ) nb on true
    where a.event_id = v_id and a.status in ('PENDING', 'APPROVED')
  loop
    if r.removed then
      v_errors := v_errors || (r.number || ' 부스에는 ''' || r.business_name || ''' 신청이 있어 삭제할 수 없습니다.');
    elsif r.new_zone <> r.cat_zone then
      v_errors := v_errors || (r.number || ' 부스는 ''' || r.business_name || ''' 신청이 있어 구역을 바꿀 수 없습니다.');
    end if;
  end loop;
  perform public.fail(v_errors);

  insert into public.events (
    id, name, region, venue, address, start_date, end_date, start_time, end_time, apply_deadline,
    description, status, floor_plan_sample, floor_plan_image_url, quota_count_mode, fee_note, created_at,
    guide, postponed_from, cancel_reason
  ) values (
    v_id, trim(p_event ->> 'name'), coalesce(p_event ->> 'region', ''), p_event ->> 'venue', coalesce(p_event ->> 'address', ''),
    (p_event ->> 'startDate')::date, (p_event ->> 'endDate')::date, p_event ->> 'startTime', p_event ->> 'endTime',
    (p_event ->> 'applyDeadline')::date, coalesce(p_event ->> 'description', ''), coalesce(p_event ->> 'status', 'OPEN'),
    coalesce(p_event #>> '{floorPlan,sample}', 'blank'), nullif(p_event #>> '{floorPlan,imageUrl}', ''),
    coalesce(p_event ->> 'quotaCountMode', 'OCCUPIED'), nullif(p_event ->> 'feeNote', ''),
    coalesce((p_event ->> 'createdAt')::timestamptz, now()),
    nullif(p_event ->> 'guide', ''), nullif(p_event ->> 'postponedFrom', '')::date, nullif(p_event ->> 'cancelReason', '')
  )
  on conflict (id) do update set
    name = excluded.name, region = excluded.region, venue = excluded.venue, address = excluded.address,
    start_date = excluded.start_date, end_date = excluded.end_date, start_time = excluded.start_time,
    end_time = excluded.end_time, apply_deadline = excluded.apply_deadline, description = excluded.description,
    status = excluded.status, floor_plan_sample = excluded.floor_plan_sample,
    floor_plan_image_url = excluded.floor_plan_image_url, quota_count_mode = excluded.quota_count_mode,
    fee_note = excluded.fee_note, guide = excluded.guide, postponed_from = excluded.postponed_from,
    cancel_reason = excluded.cancel_reason;

  delete from public.event_quotas where event_id = v_id;
  insert into public.event_quotas (event_id, category_id, max_teams)
  select v_id, q ->> 'categoryId', (q ->> 'maxTeams')::int from jsonb_array_elements(p_event -> 'quotas') q;

  delete from public.booths
   where event_id = v_id and id not in (select b ->> 'id' from jsonb_array_elements(p_booths) b);
  -- 번호 맞바꾸기(F-01 ↔ F-02)에도 unique 제약에 걸리지 않도록 임시 번호로 비운 뒤 반영
  update public.booths set number = '__tmp_' || id where event_id = v_id;
  insert into public.booths (id, event_id, number, zone, x, y, w, h, has_power, vehicle_access, memo, blocked)
  select b ->> 'id', v_id, trim(b ->> 'number'), b ->> 'zone', (b ->> 'x')::float8, (b ->> 'y')::float8,
         (b ->> 'w')::float8, (b ->> 'h')::float8, coalesce((b ->> 'hasPower')::boolean, false),
         coalesce((b ->> 'vehicleAccess')::boolean, false), nullif(b ->> 'memo', ''), coalesce((b ->> 'blocked')::boolean, false)
  from jsonb_array_elements(p_booths) b
  on conflict (id) do update set
    number = excluded.number, zone = excluded.zone, x = excluded.x, y = excluded.y, w = excluded.w, h = excluded.h,
    has_power = excluded.has_power, vehicle_access = excluded.vehicle_access, memo = excluded.memo, blocked = excluded.blocked;
end;
$$;

create or replace function public.reset_demo_data(p_db jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_demo() then perform public.fail(array['시연 모드에서만 초기화할 수 있습니다.']); end if;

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
    warning_count, no_show_count, restricted, restricted_until, created_at
  )
  select s ->> 'id', s ->> 'ownerName', s ->> 'businessName', s ->> 'businessNumber', s ->> 'phone',
         s ->> 'defaultCategoryId', s ->> 'vehicleNo', (s #>> '{penalty,warningCount}')::int,
         (s #>> '{penalty,noShowCount}')::int, (s #>> '{penalty,restricted}')::boolean,
         (s #>> '{penalty,restrictedUntil}')::date, (s ->> 'createdAt')::timestamptz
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

  insert into public.notices (id, title, body, scope, region, event_id, audience, pinned, urgent, recipient_ids, expires_at, created_at)
  select n ->> 'id', n ->> 'title', n ->> 'body', n ->> 'scope', n ->> 'region', n ->> 'eventId', n ->> 'audience',
         (n ->> 'pinned')::boolean, (n ->> 'urgent')::boolean,
         case when jsonb_typeof(n -> 'recipientIds') = 'array' then array(select jsonb_array_elements_text(n -> 'recipientIds')) end,
         (n ->> 'expiresAt')::date, (n ->> 'createdAt')::timestamptz
  from jsonb_array_elements(coalesce(p_db -> 'notices', '[]')) n;

  insert into public.notice_reads (notice_id, seller_id, read_at)
  select r ->> 'noticeId', r ->> 'sellerId', (r ->> 'readAt')::timestamptz
  from jsonb_array_elements(coalesce(p_db -> 'noticeReads', '[]')) r;
end;
$$;

-- ───────────────────────── 권한 · RLS ─────────────────────────
alter table public.waitlist enable row level security;
alter table public.notices enable row level security;
alter table public.notice_reads enable row level security;
create policy "read waitlist" on public.waitlist for select using (true);
create policy "read notices" on public.notices for select using (true);
create policy "read notice_reads" on public.notice_reads for select using (true);

grant select on public.waitlist, public.notices, public.notice_reads to anon, authenticated;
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
  public.reschedule_event(text, date, date, date, text), public.cancel_event(text, text)
to anon, authenticated;

alter publication supabase_realtime add table public.waitlist, public.notices, public.notice_reads;
