-- Judges per event
CREATE TABLE IF NOT EXISTS event_judges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name text NOT NULL,
  order_index integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Per-judge scores (separate from aggregated scores table)
CREATE TABLE IF NOT EXISTS judge_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  criterion_id uuid NOT NULL REFERENCES scoring_criteria(id) ON DELETE CASCADE,
  judge_id uuid NOT NULL REFERENCES event_judges(id) ON DELETE CASCADE,
  score integer,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(player_id, criterion_id, judge_id)
);

ALTER TABLE event_judges ENABLE ROW LEVEL SECURITY;
ALTER TABLE judge_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "event_judges_select" ON event_judges
  FOR SELECT USING (get_current_admin_id() IS NOT NULL);
CREATE POLICY "event_judges_insert" ON event_judges
  FOR INSERT WITH CHECK (get_current_admin_role() = 'super_admin');
CREATE POLICY "event_judges_update" ON event_judges
  FOR UPDATE USING (get_current_admin_role() = 'super_admin');
CREATE POLICY "event_judges_delete" ON event_judges
  FOR DELETE USING (get_current_admin_role() = 'super_admin');

CREATE POLICY "judge_scores_select" ON judge_scores
  FOR SELECT USING (get_current_admin_id() IS NOT NULL);
CREATE POLICY "judge_scores_insert" ON judge_scores
  FOR INSERT WITH CHECK (get_current_admin_id() IS NOT NULL);
CREATE POLICY "judge_scores_update" ON judge_scores
  FOR UPDATE USING (get_current_admin_id() IS NOT NULL);
