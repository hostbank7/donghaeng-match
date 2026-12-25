-- 셀러는 가입한 주 업종으로만 신청·대기 등록 (욕심 신청 → 불참 방지)
-- 업종 변경은 운영자만 (set_seller_category), 셀러 내 정보 수정에서는 업종을 바꾸지 않음

create or replace function public.guard_seller_category() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_cat text; v_name text;
begin
  if public.is_seeding() then return new; end if;
  select s.default_category_id, c.name into v_cat, v_name
    from public.sellers s left join public.categories c on c.id = s.default_category_id where s.id = new.seller_id;
  if new.category_id is distinct from v_cat then
    perform public.fail(array['가입한 주 업종(''' || coalesce(v_name, '미지정') || ''')으로만 신청할 수 있어요. 업종이 바뀌었다면 운영팀에 문의해 주세요.']);
  end if;
  return new;
end;
$$;
create trigger applications_guard_category before insert on public.applications
  for each row execute function public.guard_seller_category();
create trigger waitlist_guard_category before insert on public.waitlist
  for each row execute function public.guard_seller_category();

create or replace function public.set_seller_category(p_seller_id text, p_category_id text) returns void
language plpgsql security definer set search_path = public as $$
declare v text[]; v_zone text;
begin
  perform public.require_admin();
  if not exists (select 1 from public.sellers where id = p_seller_id) then perform public.fail(array['셀러 정보를 찾을 수 없습니다.']); end if;
  select zone into v_zone from public.categories where id = p_category_id;
  if v_zone is null then perform public.fail(array['업종을 선택해 주세요.']); end if;
  v := public.admin_regions();
  if v is not null and not (
    exists (select 1 from public.sellers where id = p_seller_id and interest_regions && v)
    or exists (select 1 from public.applications a join public.events e on e.id = a.event_id
               where a.seller_id = p_seller_id and split_part(trim(e.region), ' ', 1) = any(v))
    or exists (select 1 from public.waitlist w join public.events e on e.id = w.event_id
               where w.seller_id = p_seller_id and split_part(trim(e.region), ' ', 1) = any(v))
  ) then
    perform public.fail(array['담당 지역(' || array_to_string(v, '·') || ') 셀러만 바꿀 수 있습니다.']);
  end if;
  update public.sellers set
    default_category_id = p_category_id,
    vehicle_no = case when v_zone = 'FOOD_TRUCK' then vehicle_no else null end
  where id = p_seller_id;
end;
$$;

-- 내 정보 수정: 업종은 그대로 (운영팀만 변경)
create or replace function public.update_seller_profile(p_seller_id text, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  e text[] := '{}';
  v_phone text := regexp_replace(coalesce(p ->> 'phone', ''), '[^0-9]', '', 'g');
begin
  if not exists (select 1 from public.sellers where id = p_seller_id) then perform public.fail(array['셀러 정보를 찾을 수 없습니다.']); end if;
  if not public.is_seller(p_seller_id) then perform public.fail(array['본인 정보만 고칠 수 있습니다.']); end if;
  if trim(coalesce(p ->> 'ownerName', '')) = '' then e := e || '대표자 이름을 입력해 주세요.'::text; end if;
  if trim(coalesce(p ->> 'businessName', '')) = '' then e := e || '상호를 입력해 주세요.'::text; end if;
  if v_phone !~ '^01[0-9]{8,9}$' then e := e || '휴대폰 번호를 확인해 주세요.'::text; end if;
  if cardinality(e) > 0 then perform public.fail(e); end if;
  update public.sellers set
    owner_name = trim(p ->> 'ownerName'),
    business_name = trim(p ->> 'businessName'),
    phone = case length(v_phone)
      when 11 then substr(v_phone, 1, 3) || '-' || substr(v_phone, 4, 4) || '-' || substr(v_phone, 8)
      else substr(v_phone, 1, 3) || '-' || substr(v_phone, 4, 3) || '-' || substr(v_phone, 7) end,
    vehicle_no = nullif(trim(coalesce(p ->> 'vehicleNo', '')), '')
  where id = p_seller_id;
end;
$$;

revoke all on function public.set_seller_category(text, text) from public;
grant execute on function public.set_seller_category(text, text) to anon, authenticated;
