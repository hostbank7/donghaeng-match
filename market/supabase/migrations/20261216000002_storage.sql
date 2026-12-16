-- 도면 이미지 저장소 (Supabase Storage)
-- 공개 버킷: 셀러 화면에서 로그인 없이 도면을 볼 수 있도록
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('floor-plans', 'floor-plans', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- 업로드는 운영자만 (시연 모드에서는 누구나)
create policy "floor-plans upload by admin" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'floor-plans' and public.is_admin());

create policy "floor-plans update by admin" on storage.objects
  for update to anon, authenticated
  using (bucket_id = 'floor-plans' and public.is_admin());
