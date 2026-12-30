-- BLOCKBOARD schema for plain PostgreSQL (13+).
-- Replaces the Supabase migrations in supabase/migrations (kept for reference).
-- There are no RLS policies: only the app connects to this database, and
-- permissions are checked in the API routes. Do not expose the database publicly.

-- ── Better Auth ──────────────────────────────────────────────────────────────
create table "user" (
  id text primary key,
  name text not null,
  email text not null unique,
  "emailVerified" boolean not null default false,
  image text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  role text not null default 'admin' check (role in ('super_admin', 'admin')),
  is_active boolean not null default true,
  last_active_at timestamptz,
  avatar_url text,
  background_color text
);

create table session (
  id text primary key,
  "expiresAt" timestamptz not null,
  token text not null unique,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text not null references "user"(id) on delete cascade
);
create index idx_session_user_id on session("userId");

create table account (
  id text primary key,
  "accountId" text not null,
  "providerId" text not null,
  "userId" text not null references "user"(id) on delete cascade,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create index idx_account_user_id on account("userId");

create table verification (
  id text primary key,
  identifier text not null,
  value text not null,
  "expiresAt" timestamptz not null,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create index idx_verification_identifier on verification(identifier);

-- ── Events ───────────────────────────────────────────────────────────────────
create table events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  banner_color text default '#c0392b',
  is_enabled boolean not null default false,
  rounds_connected boolean not null default false,
  connected_rounds_advance_count integer,
  external_api_enabled boolean not null default false,
  external_api_ign_field text not null default 'Display Name',
  external_api_round_id uuid,
  external_api_criterion_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text references "user"(id) on delete set null
);
create index idx_events_created_at on events(created_at desc);

create table rounds (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  order_index integer not null,
  is_enabled boolean not null default false,
  created_at timestamptz not null default now()
);
create index idx_rounds_event_id on rounds(event_id, order_index);

create table scoring_criteria (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references rounds(id) on delete cascade,
  name text not null,
  max_score integer,
  order_index integer not null,
  created_at timestamptz not null default now()
);
create index idx_scoring_criteria_round_id on scoring_criteria(round_id, order_index);

alter table events
  add foreign key (external_api_round_id) references rounds(id) on delete set null,
  add foreign key (external_api_criterion_id) references scoring_criteria(id) on delete set null;

create table player_field_definitions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  field_name text not null,
  field_type text not null check (field_type in ('text', 'email', 'number', 'url')),
  is_required boolean not null default false,
  is_primary boolean not null default false,
  show_in_table boolean not null default true,
  is_sort_default boolean not null default false,
  sort_default_direction text not null default 'asc' check (sort_default_direction in ('asc', 'desc')),
  order_index integer not null,
  created_at timestamptz not null default now()
);
create index idx_player_field_defs_event_id on player_field_definitions(event_id, order_index);
create unique index uq_player_field_primary_per_event on player_field_definitions(event_id) where is_primary;

create table players (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  field_values jsonb not null default '{}',
  added_by text references "user"(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_players_event_id on players(event_id);

-- ── Scores ───────────────────────────────────────────────────────────────────
create table scores (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  criterion_id uuid not null references scoring_criteria(id) on delete cascade,
  score integer,
  updated_by text references "user"(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (player_id, criterion_id)
);
create index idx_scores_criterion_id on scores(criterion_id);

create table event_judges (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  order_index integer not null,
  created_at timestamptz not null default now()
);

create table judge_scores (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  criterion_id uuid not null references scoring_criteria(id) on delete cascade,
  judge_id uuid not null references event_judges(id) on delete cascade,
  score integer,
  updated_at timestamptz not null default now(),
  unique (player_id, criterion_id, judge_id)
);

create table score_locks (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  criterion_id uuid not null references scoring_criteria(id) on delete cascade,
  locked_by text not null references "user"(id) on delete cascade,
  locked_by_name text not null,
  locked_at timestamptz not null default now(),
  unique (player_id, criterion_id)
);

-- ── Admin invites, settings, audit ───────────────────────────────────────────
create table admin_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  full_name text not null,
  role text not null default 'admin' check (role in ('admin', 'super_admin')),
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  invited_by text not null references "user"(id) on delete cascade,
  invited_by_name text not null default '',
  expires_at timestamptz not null default (now() + interval '1 day'),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table settings (
  id uuid primary key default gen_random_uuid(),
  background_color text not null default '#1a0a0a',
  scoreboard_count integer not null default 5,
  scoreboard_title text not null default 'Top Participants',
  updated_at timestamptz not null default now(),
  updated_by text references "user"(id) on delete set null
);
insert into settings (id) values ('00000000-0000-0000-0000-000000000001');

create table site_config (
  id uuid primary key default gen_random_uuid(),
  site_name text not null default 'BLOCKBOARD',
  logo_char text not null default 'B',
  logo_url text,
  logo_width integer not null default 28,
  logo_height integer not null default 28,
  site_title text not null default 'BLOCKBOARD — Event Scoreboard',
  site_description text not null default 'Event scoreboard and admin dashboard',
  login_headline text not null default E'Score every round.\nCrown every champion.',
  login_subtext text not null default 'The command center for your competitions. Multi-round scoring, real-time leaderboards, and audit-ready event records.',
  cursor_tracking_enabled boolean not null default false,
  scoreboard_theme text not null default 'default',
  scoreboard_mode text not null default 'auto',
  scoreboard_start_iso text not null default '',
  scoreboard_streams jsonb not null default '[]',
  scoreboard_created_at_ms bigint not null default 0,
  winners_event_id uuid references events(id) on delete set null,
  winners_round_id uuid references rounds(id) on delete set null,
  winners_count integer not null default 10,
  winners_confetti boolean not null default true,
  winners_show_points boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by text references "user"(id) on delete set null
);
insert into site_config default values;

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id text references "user"(id) on delete set null,
  admin_name text not null,
  admin_role text not null,
  action text not null check (action in ('LOGIN','LOGOUT','CREATE','UPDATE','DELETE','ENABLE','DISABLE','UPLOAD','EXPORT')),
  target_type text,
  target_id uuid,
  details text not null,
  ip_address text,
  created_at timestamptz not null default now()
);
create index idx_audit_logs_created_at on audit_logs(created_at desc);
create index idx_audit_logs_admin_id on audit_logs(admin_id);

-- ── Functions ────────────────────────────────────────────────────────────────
create function update_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger events_updated_at before update on events for each row execute function update_updated_at();
create trigger players_updated_at before update on players for each row execute function update_updated_at();
create trigger settings_updated_at before update on settings for each row execute function update_updated_at();

-- The configured primary field is the display name; "ign" is the column name the app expects.
create function player_label(p players) returns text language sql stable as $$
  select coalesce(
    (select p.field_values->>f.field_name from player_field_definitions f
     where f.event_id = p.event_id and f.is_primary limit 1),
    p.id::text
  );
$$;

create function get_round_leaderboard(p_round_id uuid, p_limit integer default 10)
returns table(player_id uuid, ign text, total_score integer, rank bigint) language sql stable as $$
  select p.id, player_label(p), coalesce(sum(s.score), 0)::integer,
         rank() over (order by coalesce(sum(s.score), 0) desc)
  from players p
  join rounds r on r.id = p_round_id and r.event_id = p.event_id
  left join scoring_criteria c on c.round_id = r.id
  left join scores s on s.player_id = p.id and s.criterion_id = c.id
  group by p.id
  order by 3 desc, 2
  limit p_limit;
$$;

create function get_event_leaderboard(p_event_id uuid, p_limit integer default 10)
returns table(player_id uuid, ign text, total_score integer, rank bigint) language sql stable as $$
  select p.id, player_label(p), coalesce(sum(s.score), 0)::integer,
         rank() over (order by coalesce(sum(s.score), 0) desc)
  from players p
  left join scores s on s.player_id = p.id
  where p.event_id = p_event_id
  group by p.id
  order by 3 desc, 2
  limit p_limit;
$$;

-- Everyone tied at the cutoff advances together.
create function get_advancing_players(p_round_id uuid, p_advance_count integer)
returns table(player_id uuid, total_score integer, rank bigint) language sql stable as $$
  select b.player_id, b.total_score, b.rank
  from get_round_leaderboard(p_round_id, null) b
  where b.rank <= p_advance_count;
$$;
