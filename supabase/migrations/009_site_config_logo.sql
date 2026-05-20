-- Add image logo fields to site_config
alter table site_config
  add column if not exists logo_url text,
  add column if not exists logo_width integer not null default 28,
  add column if not exists logo_height integer not null default 28;

-- Create public storage bucket for logos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'logos',
  'logos',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
)
on conflict (id) do nothing;

-- Allow public read on logos bucket
create policy "logos_public_read" on storage.objects
  for select to public using (bucket_id = 'logos');
