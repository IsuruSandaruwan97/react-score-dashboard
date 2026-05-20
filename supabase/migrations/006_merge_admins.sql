-- Migration: merge admins table into Better Auth user table
-- Run AFTER db:auth has created the user table with additionalFields columns

-- ─────────────────────────────────────────────────────────────────────────────
-- Step 1: Drop ALL existing RLS policies and helper functions.
-- Policies not referencing the functions survive a CASCADE drop, so we
-- explicitly drop every policy to guarantee a clean slate.
-- ─────────────────────────────────────────────────────────────────────────────
drop policy if exists "admins_select" on admins;
drop policy if exists "admins_insert" on admins;
drop policy if exists "admins_update" on admins;

drop policy if exists "events_select_super" on events;
drop policy if exists "events_select_admin" on events;
drop policy if exists "events_insert" on events;
drop policy if exists "events_update" on events;
drop policy if exists "events_delete" on events;

drop policy if exists "rounds_select" on rounds;
drop policy if exists "rounds_insert" on rounds;
drop policy if exists "rounds_update" on rounds;
drop policy if exists "rounds_delete" on rounds;

drop policy if exists "scoring_criteria_select" on scoring_criteria;
drop policy if exists "scoring_criteria_insert" on scoring_criteria;
drop policy if exists "scoring_criteria_update" on scoring_criteria;
drop policy if exists "scoring_criteria_delete" on scoring_criteria;

drop policy if exists "pfd_select" on player_field_definitions;
drop policy if exists "pfd_insert" on player_field_definitions;
drop policy if exists "pfd_update" on player_field_definitions;
drop policy if exists "pfd_delete" on player_field_definitions;

drop policy if exists "players_select" on players;
drop policy if exists "players_insert" on players;
drop policy if exists "players_update" on players;
drop policy if exists "players_delete" on players;

drop policy if exists "scores_select" on scores;
drop policy if exists "scores_insert" on scores;
drop policy if exists "scores_update" on scores;

drop policy if exists "score_locks_select" on score_locks;
drop policy if exists "score_locks_insert" on score_locks;
drop policy if exists "score_locks_update" on score_locks;
drop policy if exists "score_locks_delete" on score_locks;

drop policy if exists "settings_select" on settings;
drop policy if exists "settings_insert" on settings;
drop policy if exists "settings_update" on settings;

drop policy if exists "audit_logs_select_super" on audit_logs;
drop policy if exists "audit_logs_select_admin" on audit_logs;
drop policy if exists "audit_logs_insert" on audit_logs;

drop function if exists get_current_admin_id() cascade;
drop function if exists get_current_admin_role() cascade;

-- ─────────────────────────────────────────────────────────────────────────────
-- Step 2: Add app columns to user table (db:auth adds them via additionalFields,
-- but this ensures they exist if migration runs before db:auth).
-- ─────────────────────────────────────────────────────────────────────────────
alter table "user" add column if not exists role text not null default 'admin' check (role in ('super_admin', 'admin'));
alter table "user" add column if not exists is_active boolean not null default true;
alter table "user" add column if not exists last_active_at timestamptz;
alter table "user" add column if not exists avatar_url text;

-- ─────────────────────────────────────────────────────────────────────────────
-- Step 3: Copy data from admins into user
-- ─────────────────────────────────────────────────────────────────────────────
update "user" u
set
  role           = a.role,
  is_active      = a.is_active,
  last_active_at = a.last_active_at,
  avatar_url     = a.avatar_url
from admins a
where u.id = a.user_id;

-- ─────────────────────────────────────────────────────────────────────────────
-- Step 4: Migrate FK columns — admins.id (uuid) → user.id (text)
-- For each table: drop FK constraint, change column type, remap values,
-- re-add FK pointing at "user".
-- ─────────────────────────────────────────────────────────────────────────────

-- events.created_by
alter table events drop constraint if exists events_created_by_fkey;
alter table events alter column created_by type text using created_by::text;
update events e
  set created_by = a.user_id
  from admins a
  where e.created_by = a.id::text;
alter table events
  add constraint events_created_by_fkey
  foreign key (created_by) references "user"(id) on delete set null;

-- players.added_by
alter table players drop constraint if exists players_added_by_fkey;
alter table players alter column added_by type text using added_by::text;
update players p
  set added_by = a.user_id
  from admins a
  where p.added_by = a.id::text;
alter table players
  add constraint players_added_by_fkey
  foreign key (added_by) references "user"(id) on delete set null;

-- scores.updated_by
alter table scores drop constraint if exists scores_updated_by_fkey;
alter table scores alter column updated_by type text using updated_by::text;
update scores s
  set updated_by = a.user_id
  from admins a
  where s.updated_by = a.id::text;
alter table scores
  add constraint scores_updated_by_fkey
  foreign key (updated_by) references "user"(id) on delete set null;

-- score_locks.locked_by
alter table score_locks drop constraint if exists score_locks_locked_by_fkey;
alter table score_locks alter column locked_by type text using locked_by::text;
update score_locks sl
  set locked_by = a.user_id
  from admins a
  where sl.locked_by = a.id::text;
alter table score_locks
  add constraint score_locks_locked_by_fkey
  foreign key (locked_by) references "user"(id) on delete cascade;

-- settings.updated_by
alter table settings drop constraint if exists settings_updated_by_fkey;
alter table settings alter column updated_by type text using updated_by::text;
update settings s
  set updated_by = a.user_id
  from admins a
  where s.updated_by = a.id::text;
alter table settings
  add constraint settings_updated_by_fkey
  foreign key (updated_by) references "user"(id) on delete set null;

-- audit_logs.admin_id
alter table audit_logs drop constraint if exists audit_logs_admin_id_fkey;
alter table audit_logs alter column admin_id type text using admin_id::text;
update audit_logs al
  set admin_id = a.user_id
  from admins a
  where al.admin_id = a.id::text;
alter table audit_logs
  add constraint audit_logs_admin_id_fkey
  foreign key (admin_id) references "user"(id) on delete set null;

-- ─────────────────────────────────────────────────────────────────────────────
-- Step 5: Drop admins table (must happen before recreating policies that
-- reference get_current_admin_id, since admins no longer exists)
-- ─────────────────────────────────────────────────────────────────────────────
drop table if exists admins cascade;

-- ─────────────────────────────────────────────────────────────────────────────
-- Step 6: Recreate helper functions against the user table
-- ─────────────────────────────────────────────────────────────────────────────
create function get_current_admin_id()
returns text
language sql
stable
security definer
as $$
  select id from "user"
  where id = current_setting('app.current_user_id', true)
  and is_active = true
  limit 1;
$$;

create function get_current_admin_role()
returns text
language sql
stable
security definer
as $$
  select role from "user"
  where id = current_setting('app.current_user_id', true)
  and is_active = true
  limit 1;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Step 7: Recreate all RLS policies (they were all dropped by CASCADE in step 1)
-- ─────────────────────────────────────────────────────────────────────────────
alter table "user" enable row level security;
create policy "user_select" on "user" for select using (get_current_admin_id() is not null);
create policy "user_insert" on "user" for insert with check (get_current_admin_role() = 'super_admin');
create policy "user_update" on "user" for update using (get_current_admin_id() is not null);

create policy "events_select_super" on events for select using (get_current_admin_role() = 'super_admin');
create policy "events_select_admin" on events for select using (get_current_admin_role() = 'admin' and is_enabled = true);
create policy "events_insert" on events for insert with check (get_current_admin_role() = 'super_admin');
create policy "events_update" on events for update using (get_current_admin_role() = 'super_admin');
create policy "events_delete" on events for delete using (get_current_admin_role() = 'super_admin');

create policy "rounds_select" on rounds for select using (get_current_admin_id() is not null);
create policy "rounds_insert" on rounds for insert with check (get_current_admin_role() = 'super_admin');
create policy "rounds_update" on rounds for update using (get_current_admin_role() = 'super_admin');
create policy "rounds_delete" on rounds for delete using (get_current_admin_role() = 'super_admin');

create policy "scoring_criteria_select" on scoring_criteria for select using (get_current_admin_id() is not null);
create policy "scoring_criteria_insert" on scoring_criteria for insert with check (get_current_admin_role() = 'super_admin');
create policy "scoring_criteria_update" on scoring_criteria for update using (get_current_admin_role() = 'super_admin');
create policy "scoring_criteria_delete" on scoring_criteria for delete using (get_current_admin_role() = 'super_admin');

create policy "pfd_select" on player_field_definitions for select using (get_current_admin_id() is not null);
create policy "pfd_insert" on player_field_definitions for insert with check (get_current_admin_role() = 'super_admin');
create policy "pfd_update" on player_field_definitions for update using (get_current_admin_role() = 'super_admin');
create policy "pfd_delete" on player_field_definitions for delete using (get_current_admin_role() = 'super_admin');

create policy "players_select" on players for select using (get_current_admin_id() is not null);
create policy "players_insert" on players for insert with check (get_current_admin_id() is not null);
create policy "players_update" on players for update using (get_current_admin_id() is not null);
create policy "players_delete" on players for delete using (get_current_admin_role() = 'super_admin');

create policy "scores_select" on scores for select using (get_current_admin_id() is not null);
create policy "scores_insert" on scores for insert with check (get_current_admin_id() is not null);
create policy "scores_update" on scores for update using (get_current_admin_id() is not null);

create policy "score_locks_select" on score_locks for select using (get_current_admin_id() is not null);
create policy "score_locks_insert" on score_locks for insert with check (get_current_admin_id() is not null);
create policy "score_locks_update" on score_locks for update using (get_current_admin_id() is not null);
create policy "score_locks_delete" on score_locks for delete using (get_current_admin_id() is not null);

create policy "settings_select" on settings for select using (get_current_admin_id() is not null);
create policy "settings_insert" on settings for insert with check (get_current_admin_role() = 'super_admin');
create policy "settings_update" on settings for update using (get_current_admin_role() = 'super_admin');

create policy "audit_logs_select_super" on audit_logs for select using (get_current_admin_role() = 'super_admin');
create policy "audit_logs_select_admin" on audit_logs
  for select using (
    get_current_admin_role() = 'admin'
    and (admin_id = get_current_admin_id() or target_type in ('event', 'round', 'player', 'score'))
  );
create policy "audit_logs_insert" on audit_logs for insert with check (true);
