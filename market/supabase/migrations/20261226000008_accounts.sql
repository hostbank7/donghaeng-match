-- 3단계: 셀러 가입 · 로그인 연결 · 지역 담당자 권한(서버 검사)
-- 시연 모드(app_config.demo_mode = true)에서는 아래 검사를 하지 않습니다.
-- 운영 모드에서는
--   · 운영자: JWT app_metadata.role = 'admin' (본사로 취급) 또는 admins.user_id = auth.uid()
--   · 지역 담당(admins.role = 'REGION'): 담당 지역 행사·신청·공지만 바꿀 수 있고, 전체 공지·입점 제한/해제는 못 함
--   · 셀러: register_seller 로 가입하면 sellers.user_id = auth.uid() 로 연결

alter table public.admins add column if not exists user_id uuid unique;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_demo()
      or coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
      or exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

-- 로그인한 지역 담당자면 담당 지역 목록, 아니면 null (= 지역 제한 없음)
create or replace function public.admin_regions() returns text[]
language sql stable security definer set search_path = public as $$
  select case when public.is_demo() then null
              else (select a.regions from public.admins a where a.user_id = auth.uid() and a.role = 'REGION' limit 1) end;
$$;

create or replace function public.check_region(p_region text) returns void
language plpgsql security definer set search_path = public as $$
declare v text[] := public.admin_regions();
begin
  if v is not null and not (split_part(trim(coalesce(p_region, '')), ' ', 1) = any(v)) then
    perform public.fail(array['담당 지역(' || array_to_string(v, '·') || ') 행사만 관리할 수 있습니다.']);
  end if;
end;
$$;

create or replace function public.guard_event_region() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_seeding() then return coalesce(new, old); end if;
  if tg_op in ('UPDATE', 'DELETE') then perform public.check_region(old.region); end if;
  if tg_op in ('INSERT', 'UPDATE') then perform public.check_region(new.region); end if;
  return coalesce(new, old);
end;
$$;
create trigger events_guard_region before insert or update or delete on public.events
  for each row execute function public.guard_event_region();

create or replace function public.guard_application_region() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_seeding() or public.admin_regions() is null then return new; end if;
  perform public.check_region((select region from public.events where id = new.event_id));
  return new;
end;
$$;
create trigger applications_guard_region before update on public.applications
  for each row execute function public.guard_application_region();

create or replace function public.guard_notice_region() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v text[] := public.admin_regions();
  r public.notices;
begin
  if public.is_seeding() or v is null then return coalesce(new, old); end if;
  foreach r in array (case tg_op when 'INSERT' then array[new] when 'DELETE' then array[old] else array[old, new] end) loop
    if r.scope = 'ALL' then
      perform public.fail(array['전체 공지는 본사만 올리거나 고칠 수 있습니다.']);
    elsif r.scope = 'REGION' then
      if not (coalesce(r.region, '') = any(v)) then
        perform public.fail(array['담당 지역(' || array_to_string(v, '·') || ') 공지만 올릴 수 있습니다.']);
      end if;
    else
      perform public.check_region((select region from public.events where id = r.event_id));
    end if;
  end loop;
  return coalesce(new, old);
end;
$$;
create trigger notices_guard_region before insert or update or delete on public.notices
  for each row execute function public.guard_notice_region();

-- ───────────────────────── 셀러 가입 ─────────────────────────
create or replace function public.register_seller(p_seller jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_errors text[] := '{}';
  v_biz text := regexp_replace(coalesce(p_seller ->> 'businessNumber', ''), '[^0-9]', '', 'g');
  v_phone text := regexp_replace(coalesce(p_seller ->> 'phone', ''), '[^0-9]', '', 'g');
  v_id text := 's-' || replace(gen_random_uuid()::text, '-', '');
  v_uid uuid := case when public.is_demo() then null else auth.uid() end;
begin
  if not public.is_demo() then
    if v_uid is null then perform public.fail(array['로그인 후 가입할 수 있습니다.']); end if;
    if exists (select 1 from public.sellers where user_id = v_uid) then
      perform public.fail(array['이미 셀러로 가입된 계정입니다.']);
    end if;
  end if;
  if trim(coalesce(p_seller ->> 'ownerName', '')) = '' then v_errors := v_errors || '대표자 이름을 입력해 주세요.'::text; end if;
  if trim(coalesce(p_seller ->> 'businessName', '')) = '' then v_errors := v_errors || '상호를 입력해 주세요.'::text; end if;
  if length(v_biz) <> 10 then
    v_errors := v_errors || '사업자등록번호 10자리를 입력해 주세요.'::text;
  elsif exists (select 1 from public.sellers where regexp_replace(business_number, '[^0-9]', '', 'g') = v_biz) then
    v_errors := v_errors || '이미 가입된 사업자등록번호입니다. 기존 계정으로 로그인하거나 운영팀에 문의해 주세요.'::text;
  end if;
  if v_phone !~ '^01[0-9]{8,9}$' then v_errors := v_errors || '휴대폰 번호를 확인해 주세요.'::text; end if;
  if not exists (select 1 from public.categories where id = p_seller ->> 'defaultCategoryId') then
    v_errors := v_errors || '주 업종을 선택해 주세요.'::text;
  end if;
  if coalesce((p_seller ->> 'agreed')::boolean, false) = false then
    v_errors := v_errors || '개인정보 수집·이용에 동의해 주세요.'::text;
  end if;
  perform public.fail(v_errors);

  insert into public.sellers (id, user_id, owner_name, business_name, business_number, phone, default_category_id, vehicle_no, interest_regions)
  values (
    v_id, v_uid, trim(p_seller ->> 'ownerName'), trim(p_seller ->> 'businessName'),
    substr(v_biz, 1, 3) || '-' || substr(v_biz, 4, 2) || '-' || substr(v_biz, 6),
    case when length(v_phone) = 11 then substr(v_phone, 1, 3) || '-' || substr(v_phone, 4, 4) || '-' || substr(v_phone, 8)
         else substr(v_phone, 1, 3) || '-' || substr(v_phone, 4, 3) || '-' || substr(v_phone, 7) end,
    p_seller ->> 'defaultCategoryId', nullif(trim(coalesce(p_seller ->> 'vehicleNo', '')), ''),
    array(select distinct trim(r) from jsonb_array_elements_text(coalesce(p_seller -> 'interestRegions', '[]')) r
          where trim(r) <> '' order by 1)
  );
  return v_id;
end;
$$;

-- 로그인한 사용자가 누구인지 (화면에서 세션을 정할 때)
create or replace function public.whoami() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'userId', auth.uid(),
    'sellerId', (select id from public.sellers where user_id = auth.uid() and auth.uid() is not null limit 1),
    'adminId', (select id from public.admins where user_id = auth.uid() and auth.uid() is not null limit 1),
    'jwtAdmin', coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
  );
$$;

-- 입점 제한·해제는 본사만 (지역 담당은 경고·노쇼 기록까지)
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
  if p_type in ('RESTRICT', 'UNRESTRICT') and public.admin_regions() is not null then
    perform public.fail(array['입점 제한·해제는 본사만 할 수 있습니다.']);
  end if;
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

-- ───────────────────────── 권한 ─────────────────────────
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
  public.mark_notifications_read(text), public.mark_notifications_sent(text[]),
  public.register_seller(jsonb), public.whoami()
to anon, authenticated;
