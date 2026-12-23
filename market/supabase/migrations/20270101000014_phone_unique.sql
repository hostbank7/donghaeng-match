-- 휴대폰 번호는 셀러마다 하나 (번호로 로그인·문자 발송), 업종 변경 시 예전 업종 자리 대기 정리

create or replace function public.guard_seller_phone() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_seeding() then return new; end if;
  if exists (
    select 1 from public.sellers
    where id <> new.id and regexp_replace(phone, '[^0-9]', '', 'g') = regexp_replace(new.phone, '[^0-9]', '', 'g')
  ) then
    perform public.fail(array['이미 다른 셀러가 쓰는 휴대폰 번호입니다. 번호를 확인하거나 운영팀에 문의해 주세요.']);
  end if;
  return new;
end;
$$;
create trigger sellers_guard_phone before insert or update of phone on public.sellers
  for each row execute function public.guard_seller_phone();

create or replace function public.clear_waitlist_on_category_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.default_category_id is distinct from old.default_category_id then
    delete from public.waitlist where seller_id = new.id and category_id <> new.default_category_id;
  end if;
  return new;
end;
$$;
create trigger sellers_clear_waitlist after update of default_category_id on public.sellers
  for each row execute function public.clear_waitlist_on_category_change();
