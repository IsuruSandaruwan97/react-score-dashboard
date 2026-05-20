-- Enable RLS on all tables
alter table admins enable row level security;
alter table events enable row level security;
alter table rounds enable row level security;
alter table scoring_criteria enable row level security;
alter table player_field_definitions enable row level security;
alter table players enable row level security;
alter table scores enable row level security;
alter table score_locks enable row level security;
alter table settings enable row level security;
alter table audit_logs enable row level security;

-- Helper function to get current admin
create or replace function get_current_admin_id()
returns uuid
language sql
stable
security definer
as $$
  select id from admins
  where user_id = (select auth.uid()::text)
  and is_active = true
  limit 1;
$$;

create or replace function get_current_admin_role()
returns text
language sql
stable
security definer
as $$
  select role from admins
  where user_id = (select auth.uid()::text)
  and is_active = true
  limit 1;
$$;

-- admins policies
create policy "admins_select" on admins
  for select using (get_current_admin_id() is not null);

create policy "admins_insert" on admins
  for insert with check (get_current_admin_role() = 'super_admin');

create policy "admins_update" on admins
  for update using (get_current_admin_role() = 'super_admin');

-- events policies
create policy "events_select_super" on events
  for select using (get_current_admin_role() = 'super_admin');

create policy "events_select_admin" on events
  for select using (get_current_admin_role() = 'admin' and is_enabled = true);

create policy "events_insert" on events
  for insert with check (get_current_admin_role() = 'super_admin');

create policy "events_update" on events
  for update using (get_current_admin_role() = 'super_admin');

create policy "events_delete" on events
  for delete using (get_current_admin_role() = 'super_admin');

-- rounds policies
create policy "rounds_select" on rounds
  for select using (get_current_admin_id() is not null);

create policy "rounds_insert" on rounds
  for insert with check (get_current_admin_role() = 'super_admin');

create policy "rounds_update" on rounds
  for update using (get_current_admin_role() = 'super_admin');

create policy "rounds_delete" on rounds
  for delete using (get_current_admin_role() = 'super_admin');

-- scoring_criteria policies
create policy "scoring_criteria_select" on scoring_criteria
  for select using (get_current_admin_id() is not null);

create policy "scoring_criteria_insert" on scoring_criteria
  for insert with check (get_current_admin_role() = 'super_admin');

create policy "scoring_criteria_update" on scoring_criteria
  for update using (get_current_admin_role() = 'super_admin');

create policy "scoring_criteria_delete" on scoring_criteria
  for delete using (get_current_admin_role() = 'super_admin');

-- player_field_definitions policies
create policy "pfd_select" on player_field_definitions
  for select using (get_current_admin_id() is not null);

create policy "pfd_insert" on player_field_definitions
  for insert with check (get_current_admin_role() = 'super_admin');

create policy "pfd_update" on player_field_definitions
  for update using (get_current_admin_role() = 'super_admin');

create policy "pfd_delete" on player_field_definitions
  for delete using (get_current_admin_role() = 'super_admin');

-- players policies
create policy "players_select" on players
  for select using (get_current_admin_id() is not null);

create policy "players_insert" on players
  for insert with check (get_current_admin_id() is not null);

create policy "players_update" on players
  for update using (get_current_admin_id() is not null);

create policy "players_delete" on players
  for delete using (get_current_admin_role() = 'super_admin');

-- scores policies
create policy "scores_select" on scores
  for select using (get_current_admin_id() is not null);

create policy "scores_insert" on scores
  for insert with check (get_current_admin_id() is not null);

create policy "scores_update" on scores
  for update using (get_current_admin_id() is not null);

-- score_locks policies
create policy "score_locks_select" on score_locks
  for select using (get_current_admin_id() is not null);

create policy "score_locks_insert" on score_locks
  for insert with check (get_current_admin_id() is not null);

create policy "score_locks_update" on score_locks
  for update using (get_current_admin_id() is not null);

create policy "score_locks_delete" on score_locks
  for delete using (get_current_admin_id() is not null);

-- settings policies
create policy "settings_select" on settings
  for select using (get_current_admin_id() is not null);

create policy "settings_update" on settings
  for update using (get_current_admin_role() = 'super_admin');

create policy "settings_insert" on settings
  for insert with check (get_current_admin_role() = 'super_admin');

-- audit_logs policies
create policy "audit_logs_select_super" on audit_logs
  for select using (get_current_admin_role() = 'super_admin');

create policy "audit_logs_select_admin" on audit_logs
  for select using (
    get_current_admin_role() = 'admin'
    and (admin_id = get_current_admin_id() or target_type in ('event', 'round', 'player', 'score'))
  );

create policy "audit_logs_insert" on audit_logs
  for insert with check (true);
