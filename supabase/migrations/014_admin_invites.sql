create table admin_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  full_name text not null,
  role text not null default 'admin' check (role in ('admin', 'super_admin')),
  token text not null unique default encode(gen_random_bytes(32), 'hex'),
  invited_by text not null references "user"(id) on delete cascade,
  invited_by_name text not null default '',
  expires_at timestamptz not null default (now() + interval '1 day'),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
