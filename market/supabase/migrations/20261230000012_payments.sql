-- 참가비 입금: 행사별 입금 계좌, 셀러 '입금했어요' → 운영자 '입금 확인'

alter table public.events add column if not exists pay_account text;
alter table public.applications add column if not exists pay_status text check (pay_status in ('REPORTED', 'CONFIRMED'));
alter table public.applications add column if not exists pay_depositor text;
alter table public.applications add column if not exists pay_reported_at timestamptz;
alter table public.applications add column if not exists pay_confirmed_at timestamptz;

-- 행사 입금 계좌 (save_event 다음에 저장소가 호출). 지역 범위는 events 트리거가 검사
create or replace function public.set_event_pay_account(p_event_id text, p_account text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  update public.events set pay_account = nullif(trim(coalesce(p_account, '')), '')
   where id = p_event_id and pay_account is distinct from nullif(trim(coalesce(p_account, '')), '');
end;
$$;

create or replace function public.report_payment(p_application_id text, p_seller_id text, p_depositor text) returns void
language plpgsql security definer set search_path = public as $$
declare v_app public.applications;
begin
  select * into v_app from public.applications where id = p_application_id for update;
  if not found then perform public.fail(array['신청 내역을 찾을 수 없습니다.']); end if;
  if v_app.seller_id <> p_seller_id or not public.is_seller(p_seller_id) then
    perform public.fail(array['본인 신청만 입금을 알릴 수 있습니다.']);
  end if;
  if v_app.status <> 'APPROVED' then perform public.fail(array['입점 확정된 신청만 입금을 알릴 수 있습니다.']); end if;
  if v_app.pay_status = 'CONFIRMED' then perform public.fail(array['이미 입금 확인이 끝났습니다.']); end if;
  if trim(coalesce(p_depositor, '')) = '' then perform public.fail(array['입금자 이름을 적어 주세요.']); end if;
  update public.applications set pay_status = 'REPORTED', pay_depositor = trim(p_depositor), pay_reported_at = now()
   where id = p_application_id;
end;
$$;

-- 운영자: 입금 확인 / 확인 취소. 지역 운영자는 applications 트리거가 담당 지역만 허용
create or replace function public.confirm_payment(p_application_id text, p_ok boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_app public.applications;
begin
  perform public.require_admin();
  select * into v_app from public.applications where id = p_application_id for update;
  if not found then perform public.fail(array['신청 내역을 찾을 수 없습니다.']); end if;
  if v_app.status <> 'APPROVED' then perform public.fail(array['입점 확정된 신청만 입금 확인할 수 있습니다.']); end if;
  if p_ok then
    update public.applications set pay_status = 'CONFIRMED', pay_confirmed_at = now() where id = p_application_id;
  else
    update public.applications set pay_status = case when pay_reported_at is not null then 'REPORTED' end, pay_confirmed_at = null
     where id = p_application_id;
  end if;
end;
$$;

-- 시연 초기화 보조: 현장 연락처·입금 계좌 · 불참 알림·입금 샘플
create or replace function public.reset_demo_seller_extras(p_db jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_demo() then perform public.fail(array['시연 모드에서만 초기화할 수 있습니다.']); end if;
  perform set_config('app.seeding', 'on', true);
  update public.events ev set field_contact = e ->> 'fieldContact', pay_account = e ->> 'payAccount'
    from jsonb_array_elements(coalesce(p_db -> 'events', '[]')) e
   where ev.id = e ->> 'id' and (e ? 'fieldContact' or e ? 'payAccount');
  update public.applications ap set
      withdraw_reason = a ->> 'withdrawReason', withdraw_requested_at = (a ->> 'withdrawRequestedAt')::timestamptz,
      pay_status = a ->> 'payStatus', pay_depositor = a ->> 'payDepositor',
      pay_reported_at = (a ->> 'payReportedAt')::timestamptz, pay_confirmed_at = (a ->> 'payConfirmedAt')::timestamptz
    from jsonb_array_elements(coalesce(p_db -> 'applications', '[]')) a
   where ap.id = a ->> 'id' and (a ? 'withdrawRequestedAt' or a ? 'payStatus');
end;
$$;

revoke execute on function public.set_event_pay_account(text, text), public.report_payment(text, text, text),
  public.confirm_payment(text, boolean) from public;
grant execute on function public.set_event_pay_account(text, text), public.report_payment(text, text, text),
  public.confirm_payment(text, boolean) to anon, authenticated;
