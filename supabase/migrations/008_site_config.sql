create table if not exists site_config (
  id uuid primary key default gen_random_uuid(),
  site_name text not null default 'BLOCKBOARD',
  logo_char text not null default 'B',
  site_title text not null default 'BLOCKBOARD — Minecraft Event Scoreboard',
  site_description text not null default 'Minecraft team event scoreboard admin dashboard',
  updated_at timestamptz not null default now(),
  updated_by text references "user"(id) on delete set null
);

-- Seed the single config row
insert into site_config (site_name, logo_char, site_title, site_description)
values ('BLOCKBOARD', 'B', 'BLOCKBOARD — Minecraft Event Scoreboard', 'Minecraft team event scoreboard admin dashboard')
on conflict do nothing;

-- Enable RLS
alter table site_config enable row level security;

-- Anyone authenticated can read
create policy "site_config_read" on site_config
  for select using (true);

-- Only super admins can update (enforced at API layer; policy is permissive for service client)
create policy "site_config_update" on site_config
  for update using (true);
