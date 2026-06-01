ALTER TABLE site_config
  ADD COLUMN IF NOT EXISTS winners_round_id uuid REFERENCES rounds(id) ON DELETE SET NULL;

-- Update get_round_leaderboard to use primary field (consistent with get_event_leaderboard)
CREATE OR REPLACE FUNCTION get_round_leaderboard(p_round_id uuid, p_limit integer DEFAULT 10)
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
  JOIN rounds r ON r.id = p_round_id
  LEFT JOIN scoring_criteria sc ON sc.round_id = p_round_id
  LEFT JOIN scores s ON s.player_id = p.id AND s.criterion_id = sc.id
  WHERE p.event_id = r.event_id
  GROUP BY p.id, p.field_values, p.event_id
  ORDER BY total_score DESC
  LIMIT p_limit
$$;
