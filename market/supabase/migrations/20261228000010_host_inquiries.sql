-- 행사 개최 문의: 누구나 접수(submit_host_inquiry), 운영자만 읽고 처리(update_host_inquiry)
-- 지역 운영자는 담당 지역(지역 첫 단어) 문의만 처리. '기타' 지역은 본사 관리자 몫.

create table if not exists public.host_inquiries (
  id text primary key,
  org_name text not null,
  contact_name text not null,
  phone text not null,
  email text,
  region text not null,
  venue text,
  preferred_date text,
  scale text,
  kind text not null check (kind in ('FLEA', 'FOOD_TRUCK', 'BOTH', 'UNSURE')),
  message text not null,
  status text not null default 'NEW' check (status in ('NEW', 'CONTACTED', 'CONFIRMED', 'CLOSED')),
  admin_memo text,
  handled_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

-- 연락처가 들어 있으므로 운영자만 읽기 (시연 모드에서는 is_admin() 이 참)
alter table public.host_inquiries enable row level security;
create policy "admins read inquiries" on public.host_inquiries for select using (public.is_admin());
grant select on public.host_inquiries to anon, authenticated;

create or replace function public.submit_host_inquiry(p jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare
  e text[] := '{}';
  v_phone text := regexp_replace(coalesce(p ->> 'phone', ''), '[^0-9]', '', 'g');
  v_key text := coalesce(p ->> 'regionKey', '');
  v_msg text := trim(coalesce(p ->> 'message', ''));
  v_id text := 'q-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10);
begin
  if trim(coalesce(p ->> 'orgName', '')) = '' then e := e || '기관·단체·회사 이름을 입력해 주세요. (개인이면 이름)'::text; end if;
  if trim(coalesce(p ->> 'contactName', '')) = '' then e := e || '담당자 이름을 입력해 주세요.'::text; end if;
  if v_phone !~ '^0[0-9]{8,10}$' then e := e || '연락처를 확인해 주세요.'::text; end if;
  if coalesce(trim(p ->> 'email'), '') <> '' and trim(p ->> 'email') !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then e := e || '이메일 형식을 확인해 주세요.'::text; end if;
  if v_key not in ('서울', '경기', '인천', '그 외') then e := e || '지역을 선택해 주세요.'::text; end if;
  if trim(coalesce(p ->> 'regionDetail', '')) = '' then e := e || '시·구 등 자세한 지역을 입력해 주세요.'::text; end if;
  if coalesce(p ->> 'kind', '') not in ('FLEA', 'FOOD_TRUCK', 'BOTH', 'UNSURE') then e := e || '원하는 행사 종류를 선택해 주세요.'::text; end if;
  if char_length(v_msg) < 10 then e := e || '문의 내용을 10자 이상 적어 주세요.'::text; end if;
  if char_length(coalesce(p ->> 'message', '')) > 2000 then e := e || '문의 내용은 2000자까지 적을 수 있어요.'::text; end if;
  if coalesce((p ->> 'agreed')::boolean, false) = false then e := e || '개인정보 수집·이용에 동의해 주세요.'::text; end if;
  if cardinality(e) > 0 then perform public.fail(e); end if;
  -- 같은 연락처로 하루 5건까지 (장난 접수 방지)
  if (select count(*) from public.host_inquiries
      where regexp_replace(phone, '[^0-9]', '', 'g') = v_phone and created_at > now() - interval '1 day') >= 5 then
    perform public.fail(array['같은 연락처로 오늘 이미 여러 번 문의하셨어요. 운영팀이 곧 연락드립니다.']);
  end if;

  insert into public.host_inquiries (id, org_name, contact_name, phone, email, region, venue, preferred_date, scale, kind, message)
  values (
    v_id, trim(p ->> 'orgName'), trim(p ->> 'contactName'),
    case length(v_phone)
      when 11 then substr(v_phone, 1, 3) || '-' || substr(v_phone, 4, 4) || '-' || substr(v_phone, 8)
      when 10 then substr(v_phone, 1, 3) || '-' || substr(v_phone, 4, 3) || '-' || substr(v_phone, 7)
      else trim(p ->> 'phone') end,
    nullif(trim(coalesce(p ->> 'email', '')), ''),
    trim((case when v_key = '그 외' then '기타' else v_key end) || ' ' || trim(p ->> 'regionDetail')),
    nullif(trim(coalesce(p ->> 'venue', '')), ''), nullif(trim(coalesce(p ->> 'preferredDate', '')), ''),
    nullif(trim(coalesce(p ->> 'scale', '')), ''), p ->> 'kind', v_msg
  );
  return v_id;
end;
$$;

create or replace function public.update_host_inquiry(p_id text, p_status text, p_memo text, p_handled_by text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_region text;
  v_regions text[] := public.admin_regions();
  v_me text;
begin
  perform public.require_admin();
  select region into v_region from public.host_inquiries where id = p_id for update;
  if not found then perform public.fail(array['문의를 찾을 수 없습니다.']); end if;
  if p_status not in ('NEW', 'CONTACTED', 'CONFIRMED', 'CLOSED') then perform public.fail(array['처리 상태를 확인해 주세요.']); end if;
  if v_regions is not null and not (split_part(v_region, ' ', 1) = any(v_regions)) then
    perform public.fail(array['담당 지역(' || array_to_string(v_regions, '·') || ') 문의만 처리할 수 있습니다.']);
  end if;
  -- 로그인한 운영자면 서버가 이름을 정함 (시연 모드는 화면에서 보낸 이름)
  select case when a.role = 'HQ' then '본사 관리자' else array_to_string(a.regions, '·') || ' 운영자' end
    into v_me from public.admins a where a.user_id = auth.uid() limit 1;
  update public.host_inquiries
     set status = p_status, admin_memo = nullif(trim(coalesce(p_memo, '')), ''),
         handled_by = coalesce(v_me, nullif(trim(coalesce(p_handled_by, '')), ''), '운영자'), updated_at = now()
   where id = p_id;
end;
$$;

-- 시연 초기화: reset_demo_data 다음에 호출 (seed.sql, 저장소 reset)
create or replace function public.reset_demo_inquiries(p_db jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_demo() then perform public.fail(array['시연 모드에서만 초기화할 수 있습니다.']); end if;
  delete from public.host_inquiries;
  insert into public.host_inquiries (id, org_name, contact_name, phone, email, region, venue, preferred_date, scale, kind, message,
                                     status, admin_memo, handled_by, created_at, updated_at)
  select q ->> 'id', q ->> 'orgName', q ->> 'contactName', q ->> 'phone', q ->> 'email', q ->> 'region', q ->> 'venue',
         q ->> 'preferredDate', q ->> 'scale', q ->> 'kind', q ->> 'message', q ->> 'status', q ->> 'adminMemo', q ->> 'handledBy',
         (q ->> 'createdAt')::timestamptz, (q ->> 'updatedAt')::timestamptz
  from jsonb_array_elements(coalesce(p_db -> 'inquiries', '[]')) q;
end;
$$;

revoke execute on function public.submit_host_inquiry(jsonb), public.update_host_inquiry(text, text, text, text),
  public.reset_demo_inquiries(jsonb) from public;
grant execute on function public.submit_host_inquiry(jsonb), public.update_host_inquiry(text, text, text, text),
  public.reset_demo_inquiries(jsonb) to anon, authenticated;

alter publication supabase_realtime add table public.host_inquiries;
