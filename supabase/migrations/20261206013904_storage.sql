-- Storage buckets for site media.
-- Both buckets are public-read (files are served by URL to every visitor) but only admins can
-- upload, replace or delete. Size and type limits are enforced by Supabase Storage itself.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('site-images', 'site-images', true, 5242880,  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('site-videos', 'site-videos', true, 52428800, array['video/mp4', 'video/webm'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Public buckets serve files through /storage/v1/object/public/... without a SELECT policy.
-- This SELECT policy lets admins list/replace objects through the API; anon gets no listing access.
create policy "Admins can read site media objects"
  on storage.objects for select
  to authenticated
  using (bucket_id in ('site-images', 'site-videos') and (select public.is_admin()));

create policy "Admins can upload site media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id in ('site-images', 'site-videos') and (select public.is_admin()));

create policy "Admins can replace site media"
  on storage.objects for update
  to authenticated
  using (bucket_id in ('site-images', 'site-videos') and (select public.is_admin()))
  with check (bucket_id in ('site-images', 'site-videos') and (select public.is_admin()));

create policy "Admins can delete site media"
  on storage.objects for delete
  to authenticated
  using (bucket_id in ('site-images', 'site-videos') and (select public.is_admin()));
