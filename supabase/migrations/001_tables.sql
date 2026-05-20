-- Enable UUID extension
create extension if not exists "pgcrypto";

-- admins table
create table if not exists admins (
  id uuid primary key default gen_random_uuid(),
  user_id text not null unique,
  full_name text not null,
  email text not null unique,
  role text not null check (role in ('super_admin', 'admin')),
  is_active boolean not null default true,
  last_active_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references admins(id),
  avatar_url text
);

-- events table
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  banner_color text default '#c0392b',
  is_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references admins(id)
);

-- rounds table
create table if not exists rounds (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  order_index integer not null,
  is_enabled boolean not null default false,
  created_at timestamptz not null default now()
);

-- scoring_criteria table
create table if not exists scoring_criteria (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references rounds(id) on delete cascade,
  name text not null,
  max_score integer,
  order_index integer not null,
  created_at timestamptz not null default now()
);

-- player_field_definitions table
create table if not exists player_field_definitions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  field_name text not null,
  field_type text not null check (field_type in ('text', 'email', 'number', 'url')),
  is_required boolean not null default false,
  order_index integer not null,
  created_at timestamptz not null default now()
);

-- players table
create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  field_values jsonb not null default '{}',
  added_by uuid not null references admins(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- scores table
create table if not exists scores (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  criterion_id uuid not null references scoring_criteria(id) on delete cascade,
  score integer,
  updated_by uuid references admins(id),
  updated_at timestamptz not null default now(),
  unique(player_id, criterion_id)
);

-- score_locks table
create table if not exists score_locks (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  criterion_id uuid not null references scoring_criteria(id) on delete cascade,
  locked_by uuid not null references admins(id),
  locked_by_name text not null,
  locked_at timestamptz not null default now(),
  unique(player_id, criterion_id)
);

-- settings table
create table if not exists settings (
  id uuid primary key default gen_random_uuid(),
  background_color text not null default '#1a0a0a',
  scoreboard_count integer not null default 5,
  scoreboard_title text not null default 'Top Players',
  updated_at timestamptz not null default now(),
  updated_by uuid references admins(id)
);

-- audit_logs table
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references admins(id),
  admin_name text not null,
  admin_role text not null,
  action text not null check (action in ('LOGIN','LOGOUT','CREATE','UPDATE','DELETE','ENABLE','DISABLE','UPLOAD','EXPORT')),
  target_type text,
  target_id uuid,
  details text not null,
  ip_address text,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_events_created_at on events(created_at desc);
create index if not exists idx_events_is_enabled on events(is_enabled);
create index if not exists idx_rounds_event_id on rounds(event_id, order_index);
create index if not exists idx_scoring_criteria_round_id on scoring_criteria(round_id, order_index);
create index if not exists idx_player_field_defs_event_id on player_field_definitions(event_id, order_index);
create index if not exists idx_players_event_id on players(event_id);
create index if not exists idx_players_field_values on players using gin(field_values);
create index if not exists idx_scores_player_id on scores(player_id);
create index if not exists idx_scores_criterion_id on scores(criterion_id);
create index if not exists idx_score_locks_locked_at on score_locks(locked_at);
create index if not exists idx_audit_logs_created_at on audit_logs(created_at desc);
create index if not exists idx_audit_logs_admin_id on audit_logs(admin_id);
create index if not exists idx_audit_logs_action on audit_logs(action);
