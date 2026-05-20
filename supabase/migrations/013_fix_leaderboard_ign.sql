-- Update get_round_leaderboard to use the configured primary field
-- instead of the hardcoded 'IGN' key from field_values.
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
    coalesce(
      (
        select p.field_values->>pfd.field_name
        from player_field_definitions pfd
        where pfd.event_id = p.event_id
          and pfd.is_primary = true
        limit 1
      ),
      p.field_values->>'IGN',
      p.field_values->>'ign',
      p.id::text
    ) as ign,
    coalesce(sum(s.score), 0)::integer as total_score,
    rank() over (order by coalesce(sum(s.score), 0) desc) as rank
  from players p
  join rounds r on r.id = p_round_id
  left join scoring_criteria sc on sc.round_id = p_round_id
  left join scores s on s.player_id = p.id and s.criterion_id = sc.id
  where p.event_id = r.event_id
  group by p.id, p.field_values, p.event_id
  order by total_score desc
  limit p_limit;
$$;
