-- ============================================================================
-- 마켓메이트 스키마 (Supabase / PostgreSQL 15+)
--
-- 원칙
--  * 테이블은 RLS로 "읽기만" 공개합니다. 쓰기는 모두 아래 RPC 함수(security definer)로만 합니다.
--  * 업종 쿼터 · 1인 1일 1행사 · 부스 점유 규칙은 RPC 안에서 행 잠금과 함께 검사하므로
--    여러 셀러가 동시에 신청해도 정원을 넘지 않습니다. (클라이언트 검사는 안내용)
--  * 규칙 위반은 SQLSTATE 'P0001' 예외로 던지며, 메시지는 줄바꿈(\n)으로 여러 개를 담습니다.
-- ============================================================================

create extension if not exists pgcrypto;

-- ───────────────────────── 설정 ─────────────────────────
create table public.app_config (
  id boolean primary key default true check (id),
  -- 시연용 기준일. null이면 한국 시간 오늘
  demo_today date,
  -- true면 로그인 없이 시연 계정으로 셀러/운영자 기능을 모두 쓸 수 있음.
  -- 실제 운영 전 반드시 false로 바꾸고 Supabase Auth를 연결할 것
  demo_mode boolean not null default true
);
insert into public.app_config (demo_today, demo_mode) values ('2026-12-16', true);

-- ───────────────────────── 테이블 ─────────────────────────
create table public.categories (
  id text primary key,
  name text not null,
  emoji text not null default '',
  zone text not null check (zone in ('FOOD_TRUCK', 'GENERAL')),
  sort int not null default 0
);

create table public.events (
  id text primary key,
  name text not null check (length(trim(name)) > 0),
  region text not null default '',
  venue text not null default '',
  address text not null default '',
  start_date date not null,
  end_date date not null,
  start_time text not null check (start_time ~ '^\d{2}:\d{2}$'),
  end_time text not null check (end_time ~ '^\d{2}:\d{2}$'),
  apply_deadline date not null,
  description text not null default '',
  status text not null default 'OPEN' check (status in ('DRAFT', 'OPEN', 'CLOSED')),
  floor_plan_sample text not null default 'blank' check (floor_plan_sample in ('waterfront', 'park', 'apartment', 'blank')),
  floor_plan_image_url text,
  quota_count_mode text not null default 'OCCUPIED' check (quota_count_mode in ('OCCUPIED', 'APPROVED')),
  fee_note text,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index events_dates_idx on public.events (start_date, end_date);

create table public.event_quotas (
  event_id text not null references public.events (id) on delete cascade,
  category_id text not null references public.categories (id),
  max_teams int not null check (max_teams >= 1),
  primary key (event_id, category_id)
);

create table public.booths (
  id text primary key,
  event_id text not null references public.events (id) on delete cascade,
  number text not null check (length(trim(number)) > 0),
  zone text not null check (zone in ('FOOD_TRUCK', 'GENERAL')),
  x double precision not null,
  y double precision not null,
  w double precision not null,
  h double precision not null,
  has_power boolean not null default false,
  vehicle_access boolean not null default false,
  memo text,
  blocked boolean not null default false,
  unique (event_id, number)
);

create table public.sellers (
  id text primary key,
  -- Supabase Auth 사용자와 연결 (demo_mode=false일 때 본인 확인에 사용)
  user_id uuid unique,
  owner_name text not null,
  business_name text not null,
  business_number text not null,
  phone text not null default '',
  default_category_id text not null references public.categories (id),
  vehicle_no text,
  warning_count int not null default 0,
  no_show_count int not null default 0,
  restricted boolean not null default false,
  restricted_until date,
  created_at timestamptz not null default now()
);
-- 동일 사업자 판단용 (숫자만 비교)
create index sellers_bizno_idx on public.sellers ((regexp_replace(business_number, '[^0-9]', '', 'g')));

create table public.penalty_records (
  id text primary key default ('p-' || gen_random_uuid()),
  seller_id text not null references public.sellers (id) on delete cascade,
  type text not null check (type in ('WARNING', 'NO_SHOW', 'LATE_CANCEL', 'RESTRICT', 'UNRESTRICT')),
  date date not null,
  event_id text references public.events (id) on delete set null,
  memo text not null default '',
  created_at timestamptz not null default clock_timestamp()
);
create index penalty_records_seller_idx on public.penalty_records (seller_id, created_at desc);

create table public.applications (
  id text primary key default ('a-' || gen_random_uuid()),
  event_id text not null references public.events (id) on delete cascade,
  -- 부스가 삭제되면 null (반려/취소 이력은 남김)
  booth_id text references public.booths (id) on delete set null,
  seller_id text not null references public.sellers (id),
  category_id text not null references public.categories (id),
  business_name text not null,
  menus text[] not null check (cardinality(menus) between 1 and 3),
  vehicle_memo text,
  doc_business_license boolean not null default false,
  doc_health_cert boolean not null default false,
  doc_insurance boolean not null default false,
  doc_vehicle_reg boolean not null default false,
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')),
  reject_reason text,
  admin_memo text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index applications_event_idx on public.applications (event_id, status);
create index applications_seller_idx on public.applications (seller_id, status);
-- 최후 방어선: 한 부스에 대기/확정 신청은 하나뿐, 한 셀러는 한 행사에 하나뿐
create unique index applications_one_active_per_booth
  on public.applications (booth_id) where status in ('PENDING', 'APPROVED');
create unique index applications_one_active_per_seller_event
  on public.applications (seller_id, event_id) where status in ('PENDING', 'APPROVED');

-- ───────────────────────── 공통 헬퍼 ─────────────────────────
create or replace function public.app_today() returns date
language sql stable as $$
  select coalesce((select demo_today from public.app_config), (now() at time zone 'Asia/Seoul')::date);
$$;

create or replace function public.is_demo() returns boolean
language sql stable as $$
  select coalesce((select demo_mode from public.app_config), false);
$$;

-- 운영자 여부: 시연 모드이거나 JWT app_metadata.role = 'admin'
create or replace function public.is_admin() returns boolean
language sql stable as $$
  select public.is_demo()
      or coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- 셀러 본인 여부: 시연 모드이거나 sellers.user_id = auth.uid()
create or replace function public.is_seller(p_seller_id text) returns boolean
language sql stable as $$
  select public.is_demo()
      or exists (select 1 from public.sellers s where s.id = p_seller_id and s.user_id = auth.uid());
$$;

create or replace function public.fail(msgs text[]) returns void
language plpgsql as $$
begin
  if cardinality(msgs) > 0 then
    raise exception using errcode = 'P0001', message = array_to_string(msgs, E'\n');
  end if;
end;
$$;

create or replace function public.require_admin() returns void
language plpgsql as $$
begin
  if not public.is_admin() then
    perform public.fail(array['운영자 권한이 필요합니다.']);
  end if;
end;
$$;

create or replace function public.zone_label(z text) returns text
language sql immutable as $$
  select case z when 'FOOD_TRUCK' then '푸드트럭 존' else '일반 부스 존' end;
$$;

create or replace function public.status_label(s text) returns text
language sql immutable as $$
  select case s when 'PENDING' then '신청 대기' when 'APPROVED' then '입점 확정'
                when 'REJECTED' then '반려' else '신청 취소' end;
$$;

create or replace function public.ko_date(d date) returns text
language sql immutable as $$
  select extract(month from d)::int || '월 ' || extract(day from d)::int || '일('
      || (array['일','월','화','수','목','금','토'])[extract(dow from d)::int + 1] || ')';
$$;

-- 업종 사용량 (행사의 쿼터 기준 반영)
create or replace function public.quota_used(p_event_id text, p_category_id text) returns int
language sql stable as $$
  select count(*)::int from public.applications a
  join public.events e on e.id = a.event_id
  where a.event_id = p_event_id and a.category_id = p_category_id
    and (a.status = 'APPROVED' or (a.status = 'PENDING' and e.quota_count_mode = 'OCCUPIED'));
$$;

-- 같은 사업자(사업자번호 기준)의 셀러 id들
create or replace function public.same_business_seller_ids(p_seller_id text) returns setof text
language sql stable as $$
  select s2.id from public.sellers s1
  join public.sellers s2
    on regexp_replace(s2.business_number, '[^0-9]', '', 'g') = regexp_replace(s1.business_number, '[^0-9]', '', 'g')
  where s1.id = p_seller_id;
$$;

-- ───────────────────────── 셀러: 부스 신청 ─────────────────────────
create or replace function public.submit_application(
  p_seller_id text,
  p_event_id text,
  p_booth_id text,
  p_category_id text,
  p_business_name text,
  p_menus text[],
  p_vehicle_memo text,
  p_docs jsonb
) returns public.applications
language plpgsql security definer set search_path = public as $$
declare
  v_event public.events;
  v_seller public.sellers;
  v_cat public.categories;
  v_booth public.booths;
  v_max int;
  v_menus text[];
  v_errors text[] := '{}';
  v_missing text[] := '{}';
  v_conflict record;
  v_today date := public.app_today();
  v_app public.applications;
begin
  if not public.is_seller(p_seller_id) then
    perform public.fail(array['본인 계정으로만 신청할 수 있습니다.']);
  end if;

  -- 같은 행사의 동시 신청을 직렬화 (쿼터 경쟁 방지)
  select * into v_event from public.events where id = p_event_id for update;
  if not found then perform public.fail(array['행사를 찾을 수 없습니다.']); end if;
  -- 같은 사업자의 다른 행사 동시 신청을 직렬화 (날짜 중복 경쟁 방지)
  perform 1 from public.sellers where id in (select public.same_business_seller_ids(p_seller_id)) order by id for update;
  select * into v_seller from public.sellers where id = p_seller_id;
  if not found then perform public.fail(array['셀러 정보를 찾을 수 없습니다.']); end if;
  select * into v_cat from public.categories where id = p_category_id;

  -- 입력값
  v_menus := array(select trim(m) from unnest(coalesce(p_menus, '{}')) m where trim(m) <> '');
  if trim(coalesce(p_business_name, '')) = '' then v_errors := v_errors || '상호명을 입력해 주세요.'::text; end if;
  if cardinality(v_menus) = 0 then v_errors := v_errors || '대표 메뉴/품목을 1개 이상 입력해 주세요.'::text; end if;
  if cardinality(v_menus) > 3 then v_errors := v_errors || '대표 메뉴는 최대 3개까지 입력할 수 있습니다.'::text; end if;
  if not coalesce((p_docs ->> 'businessLicense')::boolean, false) then v_missing := v_missing || '사업자등록증'::text; end if;
  if not coalesce((p_docs ->> 'insurance')::boolean, false) then v_missing := v_missing || '영업배상책임보험'::text; end if;
  if v_cat.zone = 'FOOD_TRUCK' then
    if not coalesce((p_docs ->> 'healthCert')::boolean, false) then v_missing := v_missing || '보건증(위생교육 이수증)'::text; end if;
    if not coalesce((p_docs ->> 'vehicleReg')::boolean, false) then v_missing := v_missing || '차량등록증·푸드트럭 영업신고증'::text; end if;
  end if;
  if cardinality(v_missing) > 0 then
    v_errors := v_errors || ('필수 서류를 확인해 주세요: ' || array_to_string(v_missing, ', '));
  end if;
  perform public.fail(v_errors);

  -- 행사 상태
  if v_event.status <> 'OPEN' then
    v_errors := v_errors || '현재 모집 중인 행사가 아닙니다.'::text;
  elsif v_today > v_event.apply_deadline then
    v_errors := v_errors || ('신청 마감일(' || v_event.apply_deadline || ')이 지났습니다.');
  end if;

  -- 입점 제한
  if v_seller.restricted and (v_seller.restricted_until is null or v_seller.restricted_until >= v_today) then
    v_errors := v_errors || ('노쇼/경고 누적으로 '
      || coalesce(v_seller.restricted_until::text || '까지 ', '')
      || '입점 신청이 제한된 계정입니다. 운영팀에 문의해 주세요.');
  end if;

  -- 업종 쿼터
  select max_teams into v_max from public.event_quotas where event_id = p_event_id and category_id = p_category_id;
  if v_max is null or v_cat.id is null then
    v_errors := v_errors || '이 행사에서 모집하지 않는 업종입니다.'::text;
  elsif public.quota_used(p_event_id, p_category_id) >= v_max then
    v_errors := v_errors || ('''' || v_cat.name || ''' 업종은 최대 ' || v_max || '팀이 모두 찼습니다 (마감).');
  end if;

  -- 1인 1일 1행사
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

  -- 부스
  select * into v_booth from public.booths where id = p_booth_id and event_id = p_event_id;
  if not found then
    v_errors := v_errors || '부스를 찾을 수 없습니다.'::text;
  else
    if v_booth.blocked or exists (
      select 1 from public.applications where booth_id = v_booth.id and status in ('PENDING', 'APPROVED')
    ) then
      v_errors := v_errors || (v_booth.number || ' 부스는 신청할 수 없는 상태입니다.');
    end if;
    if v_cat.id is not null and v_cat.zone <> v_booth.zone then
      v_errors := v_errors || ('''' || v_cat.name || ''' 업종은 ' || public.zone_label(v_cat.zone) || ' 부스만 신청할 수 있습니다.');
    end if;
  end if;
  perform public.fail(v_errors);

  insert into public.applications (
    event_id, booth_id, seller_id, category_id, business_name, menus, vehicle_memo,
    doc_business_license, doc_health_cert, doc_insurance, doc_vehicle_reg
  ) values (
    p_event_id, p_booth_id, p_seller_id, p_category_id, trim(p_business_name), v_menus, nullif(trim(coalesce(p_vehicle_memo, '')), ''),
    coalesce((p_docs ->> 'businessLicense')::boolean, false), coalesce((p_docs ->> 'healthCert')::boolean, false),
    coalesce((p_docs ->> 'insurance')::boolean, false), coalesce((p_docs ->> 'vehicleReg')::boolean, false)
  ) returning * into v_app;
  return v_app;
end;
$$;

create or replace function public.cancel_my_application(p_application_id text, p_seller_id text) returns void
language plpgsql security definer set search_path = public as $$
declare v_app public.applications;
begin
  select * into v_app from public.applications where id = p_application_id for update;
  if not found then perform public.fail(array['신청 내역을 찾을 수 없습니다.']); end if;
  if v_app.seller_id <> p_seller_id or not public.is_seller(p_seller_id) then
    perform public.fail(array['본인 신청만 취소할 수 있습니다.']);
  end if;
  if v_app.status <> 'PENDING' then
    perform public.fail(array['대기 중인 신청만 직접 취소할 수 있습니다. 확정 건은 운영팀에 문의해 주세요.']);
  end if;
  update public.applications set status = 'CANCELLED', decided_at = now() where id = p_application_id;
end;
$$;

-- ───────────────────────── 운영자: 신청 처리 ─────────────────────────
create or replace function public.approve_application(p_application_id text, p_admin_memo text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_app public.applications;
  v_event public.events;
  v_max int;
  v_approved int;
  v_errors text[] := '{}';
begin
  perform public.require_admin();
  select * into v_app from public.applications where id = p_application_id;
  if not found then perform public.fail(array['신청 내역을 찾을 수 없습니다.']); end if;
  select * into v_event from public.events where id = v_app.event_id for update;
  select * into v_app from public.applications where id = p_application_id for update;

  if v_app.status <> 'PENDING' then v_errors := v_errors || '대기 중인 신청만 승인할 수 있습니다.'::text; end if;
  select max_teams into v_max from public.event_quotas where event_id = v_app.event_id and category_id = v_app.category_id;
  select count(*) into v_approved from public.applications
    where event_id = v_app.event_id and category_id = v_app.category_id and status = 'APPROVED';
  if v_max is not null and v_approved >= v_max then
    v_errors := v_errors || ('''' || (select name from public.categories where id = v_app.category_id)
      || ''' 업종 확정 팀이 이미 최대(' || v_max || '팀)입니다.');
  end if;
  if exists (
    select 1 from public.applications a join public.events e on e.id = a.event_id
    where a.seller_id in (select public.same_business_seller_ids(v_app.seller_id))
      and a.id <> v_app.id and a.status = 'APPROVED'
      and e.start_date <= v_event.end_date and v_event.start_date <= e.end_date
  ) then
    v_errors := v_errors || '이 셀러는 같은 날짜의 다른 행사에 이미 입점 확정되어 있습니다.'::text;
  end if;
  perform public.fail(v_errors);

  update public.applications
     set status = 'APPROVED', decided_at = now(), admin_memo = coalesce(nullif(p_admin_memo, ''), admin_memo)
   where id = p_application_id;
end;
$$;

create or replace function public.reject_application(p_application_id text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare v_app public.applications;
begin
  perform public.require_admin();
  select * into v_app from public.applications where id = p_application_id for update;
  if not found then perform public.fail(array['신청 내역을 찾을 수 없습니다.']); end if;
  if v_app.status <> 'PENDING' then perform public.fail(array['대기 중인 신청만 반려할 수 있습니다.']); end if;
  if trim(coalesce(p_reason, '')) = '' then perform public.fail(array['반려 사유를 입력해 주세요.']); end if;
  update public.applications set status = 'REJECTED', reject_reason = trim(p_reason), decided_at = now()
   where id = p_application_id;
end;
$$;

-- 대기/확정 건 취소 → 공석
create or replace function public.cancel_application(p_application_id text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare v_app public.applications;
begin
  perform public.require_admin();
  select * into v_app from public.applications where id = p_application_id for update;
  if not found then perform public.fail(array['신청 내역을 찾을 수 없습니다.']); end if;
  if v_app.status not in ('PENDING', 'APPROVED') then
    perform public.fail(array['대기/확정 상태의 신청만 취소할 수 있습니다.']);
  end if;
  update public.applications
     set status = 'CANCELLED', reject_reason = coalesce(nullif(trim(coalesce(p_reason, '')), ''), '운영팀 취소'), decided_at = now()
   where id = p_application_id;
end;
$$;

create or replace function public.reassign_booth(p_application_id text, p_booth_id text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_app public.applications;
  v_booth public.booths;
  v_cat public.categories;
  v_errors text[] := '{}';
begin
  perform public.require_admin();
  select * into v_app from public.applications where id = p_application_id;
  if not found then perform public.fail(array['신청 내역을 찾을 수 없습니다.']); end if;
  perform 1 from public.events where id = v_app.event_id for update;
  select * into v_app from public.applications where id = p_application_id for update;

  if v_app.status not in ('PENDING', 'APPROVED') then
    v_errors := v_errors || '대기/확정 상태의 신청만 부스를 변경할 수 있습니다.'::text;
  end if;
  select * into v_booth from public.booths where id = p_booth_id and event_id = v_app.event_id;
  if not found then
    perform public.fail(v_errors || '같은 행사의 부스만 선택할 수 있습니다.'::text);
  end if;
  if v_booth.id = v_app.booth_id then
    v_errors := v_errors || '현재 배정된 부스와 같습니다.'::text;
  elsif v_booth.blocked or exists (
    select 1 from public.applications where booth_id = v_booth.id and status in ('PENDING', 'APPROVED')
  ) then
    v_errors := v_errors || (v_booth.number || ' 부스는 비어 있지 않습니다.');
  end if;
  select * into v_cat from public.categories where id = v_app.category_id;
  if v_cat.zone <> v_booth.zone then
    v_errors := v_errors || ('''' || v_cat.name || ''' 업종은 ' || public.zone_label(v_cat.zone) || '에만 배정할 수 있습니다.');
  end if;
  perform public.fail(v_errors);
  update public.applications set booth_id = p_booth_id where id = p_application_id;
end;
$$;

-- ───────────────────────── 운영자: 행사 · 도면 · 쿼터 ─────────────────────────
-- p_event: MarketEvent(JSON, camelCase), p_booths: Booth[](JSON)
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
    description, status, floor_plan_sample, floor_plan_image_url, quota_count_mode, fee_note, created_at
  ) values (
    v_id, trim(p_event ->> 'name'), coalesce(p_event ->> 'region', ''), p_event ->> 'venue', coalesce(p_event ->> 'address', ''),
    (p_event ->> 'startDate')::date, (p_event ->> 'endDate')::date, p_event ->> 'startTime', p_event ->> 'endTime',
    (p_event ->> 'applyDeadline')::date, coalesce(p_event ->> 'description', ''), coalesce(p_event ->> 'status', 'OPEN'),
    coalesce(p_event #>> '{floorPlan,sample}', 'blank'), nullif(p_event #>> '{floorPlan,imageUrl}', ''),
    coalesce(p_event ->> 'quotaCountMode', 'OCCUPIED'), nullif(p_event ->> 'feeNote', ''),
    coalesce((p_event ->> 'createdAt')::timestamptz, now())
  )
  on conflict (id) do update set
    name = excluded.name, region = excluded.region, venue = excluded.venue, address = excluded.address,
    start_date = excluded.start_date, end_date = excluded.end_date, start_time = excluded.start_time,
    end_time = excluded.end_time, apply_deadline = excluded.apply_deadline, description = excluded.description,
    status = excluded.status, floor_plan_sample = excluded.floor_plan_sample,
    floor_plan_image_url = excluded.floor_plan_image_url, quota_count_mode = excluded.quota_count_mode,
    fee_note = excluded.fee_note;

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

create or replace function public.delete_event(p_event_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  delete from public.events where id = p_event_id;
end;
$$;

-- ───────────────────────── 운영자: 패널티 ─────────────────────────
-- 노쇼 2회 또는 경고 3회 누적 시 자동 90일 제한 (TS: NO_SHOW_RESTRICT_THRESHOLD 등과 같은 값)
create or replace function public.add_penalty(p_seller_id text, p_type text, p_memo text, p_event_id text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_s public.sellers;
  v_today date := public.app_today();
  v_label text := case p_type when 'WARNING' then '경고' when 'NO_SHOW' then '노쇼' when 'LATE_CANCEL' then '당일 취소'
                              when 'RESTRICT' then '입점 제한' else '제한 해제' end;
begin
  perform public.require_admin();
  select * into v_s from public.sellers where id = p_seller_id for update;
  if not found then perform public.fail(array['셀러를 찾을 수 없습니다.']); end if;

  insert into public.penalty_records (seller_id, type, date, event_id, memo)
  values (p_seller_id, p_type, v_today, p_event_id, coalesce(nullif(trim(coalesce(p_memo, '')), ''), v_label || ' 처리'));

  if p_type in ('WARNING', 'LATE_CANCEL') then v_s.warning_count := v_s.warning_count + 1; end if;
  if p_type = 'NO_SHOW' then v_s.no_show_count := v_s.no_show_count + 1; end if;
  if p_type = 'RESTRICT' then v_s.restricted := true; v_s.restricted_until := v_today + 90; end if;
  if p_type = 'UNRESTRICT' then v_s.restricted := false; v_s.restricted_until := null; end if;
  -- 자동 제한은 경고/노쇼 기록 때만 판단 (수동 제한·해제는 그대로 존중)
  if p_type in ('WARNING', 'LATE_CANCEL', 'NO_SHOW')
     and not v_s.restricted and (v_s.no_show_count >= 2 or v_s.warning_count >= 3) then
    v_s.restricted := true;
    v_s.restricted_until := v_today + 90;
    insert into public.penalty_records (seller_id, type, date, event_id, memo)
    values (p_seller_id, 'RESTRICT', v_today, p_event_id,
            '자동 제한: 노쇼 ' || v_s.no_show_count || '회 / 경고 ' || v_s.warning_count || '회 누적 (90일)');
  end if;

  update public.sellers set warning_count = v_s.warning_count, no_show_count = v_s.no_show_count,
         restricted = v_s.restricted, restricted_until = v_s.restricted_until
   where id = p_seller_id;
end;
$$;

-- ───────────────────────── 시연 데이터 적재/초기화 ─────────────────────────
-- p_db: 앱의 Database 스냅샷(JSON). 시연 모드에서만 동작합니다.
create or replace function public.reset_demo_data(p_db jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_demo() then perform public.fail(array['시연 모드에서만 초기화할 수 있습니다.']); end if;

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
    description, status, floor_plan_sample, floor_plan_image_url, quota_count_mode, fee_note, created_at
  )
  select e ->> 'id', e ->> 'name', e ->> 'region', e ->> 'venue', e ->> 'address',
         (e ->> 'startDate')::date, (e ->> 'endDate')::date, e ->> 'startTime', e ->> 'endTime',
         (e ->> 'applyDeadline')::date, coalesce(e ->> 'description', ''), e ->> 'status',
         e #>> '{floorPlan,sample}', e #>> '{floorPlan,imageUrl}', e ->> 'quotaCountMode', e ->> 'feeNote',
         (e ->> 'createdAt')::timestamptz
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
    status, reject_reason, admin_memo, created_at, decided_at
  )
  select a ->> 'id', a ->> 'eventId', nullif(a ->> 'boothId', ''), a ->> 'sellerId', a ->> 'categoryId', a ->> 'businessName',
         array(select jsonb_array_elements_text(a -> 'menus')), a ->> 'vehicleMemo',
         (a #>> '{docs,businessLicense}')::boolean, (a #>> '{docs,healthCert}')::boolean,
         (a #>> '{docs,insurance}')::boolean, (a #>> '{docs,vehicleReg}')::boolean,
         a ->> 'status', a ->> 'rejectReason', a ->> 'adminMemo',
         (a ->> 'createdAt')::timestamptz, (a ->> 'decidedAt')::timestamptz
  from jsonb_array_elements(p_db -> 'applications') a;
end;
$$;

-- ───────────────────────── 권한 · RLS ─────────────────────────
alter table public.app_config enable row level security;
alter table public.categories enable row level security;
alter table public.events enable row level security;
alter table public.event_quotas enable row level security;
alter table public.booths enable row level security;
alter table public.sellers enable row level security;
alter table public.penalty_records enable row level security;
alter table public.applications enable row level security;

-- MVP: 모든 화면이 전체 스냅샷을 읽으므로 읽기는 공개.
-- 운영 전환 시 sellers(연락처)·penalty_records·applications는 본인/운영자만 읽도록 좁힐 것.
create policy "read app_config" on public.app_config for select using (true);
create policy "read categories" on public.categories for select using (true);
create policy "read events" on public.events for select using (status <> 'DRAFT' or public.is_admin());
create policy "read event_quotas" on public.event_quotas for select using (true);
create policy "read booths" on public.booths for select using (true);
create policy "read sellers" on public.sellers for select using (true);
create policy "read penalty_records" on public.penalty_records for select using (true);
create policy "read applications" on public.applications for select using (true);
-- 쓰기 정책은 두지 않습니다 → 테이블 직접 insert/update/delete 불가, RPC로만 변경

grant select on all tables in schema public to anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.app_today(), public.is_demo(), public.is_admin(), public.is_seller(text),
  public.submit_application(text, text, text, text, text, text[], text, jsonb),
  public.cancel_my_application(text, text),
  public.approve_application(text, text), public.reject_application(text, text),
  public.cancel_application(text, text), public.reassign_booth(text, text),
  public.save_event(jsonb, jsonb), public.delete_event(text),
  public.add_penalty(text, text, text, text), public.reset_demo_data(jsonb)
to anon, authenticated;

-- 실시간 반영 (다른 브라우저/관리자 화면에서 바뀐 내용이 바로 보이도록)
alter publication supabase_realtime add table
  public.events, public.event_quotas, public.booths, public.sellers, public.penalty_records, public.applications;
