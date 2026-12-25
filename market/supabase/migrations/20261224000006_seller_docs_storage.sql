-- 셀러 서류 파일 저장소 (비공개 버킷) — 열람은 짧은 서명 URL로만
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('seller-docs', 'seller-docs', false, 2097152, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- 경로: <셀러 id>/<서류 종류>-<시각>.<확장자>
create policy "seller-docs upload by owner" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'seller-docs' and public.is_seller((storage.foldername(name))[1]));

create policy "seller-docs read by owner or admin" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'seller-docs' and (public.is_admin() or public.is_seller((storage.foldername(name))[1])));
