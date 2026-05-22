-- Create public storage bucket for admin profile avatars
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
on conflict (id) do nothing;

-- Allow public read on avatars bucket
create policy "avatars_public_read" on storage.objects
  for select to public using (bucket_id = 'avatars');

-- Allow authenticated users to upload their own avatar
create policy "avatars_auth_insert" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'avatars'
    and name like 'avatars/' || auth.uid()::text || '.%'
  );

-- Allow authenticated users to overwrite their own avatar (upsert)
create policy "avatars_auth_update" on storage.objects
  for update to authenticated using (
    bucket_id = 'avatars'
    and name like 'avatars/' || auth.uid()::text || '.%'
  );
