-- 거리형(보행로) 샘플 도면 추가
alter table public.events drop constraint if exists events_floor_plan_sample_check;
alter table public.events add constraint events_floor_plan_sample_check
  check (floor_plan_sample in ('waterfront', 'park', 'apartment', 'street', 'blank'));
