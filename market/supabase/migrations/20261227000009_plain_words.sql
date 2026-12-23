-- 셀러에게 가는 알림·문자 문구를 쉬운 말로: '노쇼' → '무단 불참'
-- (notify.ts 의 PENALTY_DISPLAY 와 같음. 권한은 기존 함수 그대로 유지)
create or replace function public.penalty_label(t text) returns text
language sql immutable as $$
  select case t when 'WARNING' then '경고' when 'NO_SHOW' then '무단 불참' when 'LATE_CANCEL' then '당일 취소'
                when 'RESTRICT' then '입점 제한' else '제한 해제' end;
$$;
