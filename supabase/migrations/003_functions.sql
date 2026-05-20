-- Function: get player total for a round
create or replace function get_player_round_total(p_player_id uuid, p_round_id uuid)
returns integer
language sql
stable
as $$
  select coalesce(
    (
      select sum(s.score)
      from scores s
      join scoring_criteria sc on sc.id = s.criterion_id
      where s.player_id = p_player_id
      and sc.round_id = p_round_id
      and s.score is not null
    ),
    0
  )::integer;
$$;

-- Function: get player total across all rounds for an event
create or replace function get_player_event_total(p_player_id uuid, p_event_id uuid)
returns integer
language sql
stable
as $$
  select coalesce(
    (
      select sum(s.score)
      from scores s
      join scoring_criteria sc on sc.id = s.criterion_id
      join rounds r on r.id = sc.round_id
      where s.player_id = p_player_id
      and r.event_id = p_event_id
      and s.score is not null
    ),
    0
  )::integer;
$$;

-- Function: get round leaderboard (ranked players)
create or replace function get_round_leaderboard(p_round_id uuid, p_limit integer default 10)
returns table(
  player_id uuid,
  ign text,
  total_score integer,
  rank bigint
)
language sql
stable
as $$
  select
    p.id as player_id,
    coalesce(p.field_values->>'IGN', p.id::text) as ign,
    coalesce(sum(s.score), 0)::integer as total_score,
    rank() over (order by coalesce(sum(s.score), 0) desc) as rank
  from players p
  join rounds r on r.id = p_round_id
  left join scoring_criteria sc on sc.round_id = p_round_id
  left join scores s on s.player_id = p.id and s.criterion_id = sc.id
  where p.event_id = r.event_id
  group by p.id, p.field_values
  order by total_score desc
  limit p_limit;
$$;

-- Function: clean stale locks older than 60 seconds
create or replace function clean_stale_locks()
returns void
language sql
as $$
  delete from score_locks
  where locked_at < now() - interval '60 seconds';
$$;

-- Trigger function: update updated_at timestamp
create or replace function update_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Apply updated_at trigger to events
drop trigger if exists events_updated_at on events;
create trigger events_updated_at
  before update on events
  for each row execute function update_updated_at();

-- Apply updated_at trigger to players
drop trigger if exists players_updated_at on players;
create trigger players_updated_at
  before update on players
  for each row execute function update_updated_at();

-- Apply updated_at trigger to settings
drop trigger if exists settings_updated_at on settings;
create trigger settings_updated_at
  before update on settings
  for each row execute function update_updated_at();
