-- 셀러 스스로: 불참 알리기(확정 건 취소 요청), 내 정보 수정 · 행사 현장 연락처

alter table public.events add column if not exists field_contact text;
alter table public.applications add column if not exists withdraw_reason text;
alter table public.applications add column if not exists withdraw_requested_at timestamptz;

-- 행사 현장 연락처 (save_event 다음에 저장소가 호출). 지역 운영자 범위는 events 트리거가 검사
create or replace function public.set_event_field_contact(p_event_id text, p_contact text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  update public.events set field_contact = nullif(trim(coalesce(p_contact, '')), '')
   where id = p_event_id and field_contact is distinct from nullif(trim(coalesce(p_contact, '')), '');
end;
$$;

-- 불참 알리기: 확정 건만, 끝나지 않은 행사, 한 번만. 실제 취소는 운영자가 cancel_application 으로
create or replace function public.request_withdraw(p_application_id text, p_seller_id text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_app public.applications;
  v_end date;
begin
  select * into v_app from public.applications where id = p_application_id for update;
  if not found then perform public.fail(array['신청 내역을 찾을 수 없습니다.']); end if;
  if v_app.seller_id <> p_seller_id or not public.is_seller(p_seller_id) then
    perform public.fail(array['본인 신청만 불참을 알릴 수 있습니다.']);
  end if;
  if v_app.status <> 'APPROVED' then
    perform public.fail(array['입점 확정된 신청만 불참을 알릴 수 있습니다. 승인 대기 중이면 신청 취소를 눌러 주세요.']);
  end if;
  select end_date into v_end from public.events where id = v_app.event_id;
  if v_end < public.app_today() then perform public.fail(array['이미 끝난 행사입니다.']); end if;
  if v_app.withdraw_requested_at is not null then perform public.fail(array['이미 불참을 알렸습니다. 운영팀이 확인 중이에요.']); end if;
  if trim(coalesce(p_reason, '')) = '' then perform public.fail(array['불참 사유를 적어 주세요.']); end if;
  update public.applications set withdraw_reason = trim(p_reason), withdraw_requested_at = now() where id = p_application_id;
end;
$$;

-- 내 정보 수정 (사업자등록번호는 그대로)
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
  if not exists (select 1 from public.categories where id = p ->> 'defaultCategoryId') then e := e || '주 업종을 선택해 주세요.'::text; end if;
  if cardinality(e) > 0 then perform public.fail(e); end if;
  update public.sellers set
    owner_name = trim(p ->> 'ownerName'),
    business_name = trim(p ->> 'businessName'),
    phone = case length(v_phone)
      when 11 then substr(v_phone, 1, 3) || '-' || substr(v_phone, 4, 4) || '-' || substr(v_phone, 8)
      else substr(v_phone, 1, 3) || '-' || substr(v_phone, 4, 3) || '-' || substr(v_phone, 7) end,
    default_category_id = p ->> 'defaultCategoryId',
    vehicle_no = nullif(trim(coalesce(p ->> 'vehicleNo', '')), '')
  where id = p_seller_id;
end;
$$;

-- 시연 초기화: reset_demo_data 다음에 호출 (현장 연락처 · 불참 알림 샘플)
create or replace function public.reset_demo_seller_extras(p_db jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_demo() then perform public.fail(array['시연 모드에서만 초기화할 수 있습니다.']); end if;
  perform set_config('app.seeding', 'on', true);
  update public.events ev set field_contact = e ->> 'fieldContact'
    from jsonb_array_elements(coalesce(p_db -> 'events', '[]')) e
   where ev.id = e ->> 'id' and e ? 'fieldContact';
  update public.applications ap set withdraw_reason = a ->> 'withdrawReason', withdraw_requested_at = (a ->> 'withdrawRequestedAt')::timestamptz
    from jsonb_array_elements(coalesce(p_db -> 'applications', '[]')) a
   where ap.id = a ->> 'id' and a ? 'withdrawRequestedAt';
end;
$$;

revoke execute on function public.set_event_field_contact(text, text), public.request_withdraw(text, text, text),
  public.update_seller_profile(text, jsonb), public.reset_demo_seller_extras(jsonb) from public;
grant execute on function public.set_event_field_contact(text, text), public.request_withdraw(text, text, text),
  public.update_seller_profile(text, jsonb), public.reset_demo_seller_extras(jsonb) to anon, authenticated;
