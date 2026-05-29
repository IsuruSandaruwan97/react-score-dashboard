-- Add connected rounds configuration to the events table
ALTER TABLE events
  ADD COLUMN IF NOT EXISTS rounds_connected boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS connected_rounds_advance_count integer;

-- Returns players who advance from a given round.
-- Uses RANK() so all players tied at the cutoff boundary advance together.
CREATE OR REPLACE FUNCTION get_advancing_players(
  p_round_id uuid,
  p_advance_count integer
)
RETURNS TABLE(player_id uuid, total_score integer, rank bigint)
LANGUAGE sql STABLE
SECURITY DEFINER
AS $$
  WITH round_scores AS (
    SELECT
      p.id AS player_id,
      COALESCE(SUM(s.score), 0)::integer AS total_score
    FROM players p
    JOIN rounds r ON r.id = p_round_id
    LEFT JOIN scoring_criteria sc ON sc.round_id = p_round_id
    LEFT JOIN scores s ON s.player_id = p.id AND s.criterion_id = sc.id
    WHERE p.event_id = r.event_id
    GROUP BY p.id
  ),
  ranked AS (
    SELECT
      player_id,
      total_score,
      rank() OVER (ORDER BY total_score DESC) AS rank
    FROM round_scores
  )
  SELECT player_id, total_score, rank
  FROM ranked
  WHERE rank <= p_advance_count
$$;

-- Returns event-wide leaderboard (total score summed across all rounds).
CREATE OR REPLACE FUNCTION get_event_leaderboard(
  p_event_id uuid,
  p_limit integer DEFAULT 10
)
RETURNS TABLE(player_id uuid, ign text, total_score integer, rank bigint)
LANGUAGE sql STABLE
SECURITY DEFINER
AS $$
  SELECT
    p.id AS player_id,
    COALESCE(
      (
        SELECT p.field_values->>pfd.field_name
        FROM player_field_definitions pfd
        WHERE pfd.event_id = p.event_id AND pfd.is_primary = true
        LIMIT 1
      ),
      p.field_values->>'IGN',
      p.field_values->>'ign',
      p.id::text
    ) AS ign,
    COALESCE(SUM(s.score), 0)::integer AS total_score,
    rank() OVER (ORDER BY COALESCE(SUM(s.score), 0) DESC) AS rank
  FROM players p
  LEFT JOIN rounds r ON r.event_id = p_event_id
  LEFT JOIN scoring_criteria sc ON sc.round_id = r.id
  LEFT JOIN scores s ON s.player_id = p.id AND s.criterion_id = sc.id
  WHERE p.event_id = p_event_id
  GROUP BY p.id, p.field_values, p.event_id
  ORDER BY total_score DESC
  LIMIT p_limit
$$;
