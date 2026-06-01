ALTER TABLE events
  ADD COLUMN IF NOT EXISTS external_api_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS external_api_ign_field text NOT NULL DEFAULT 'IGN',
  ADD COLUMN IF NOT EXISTS external_api_round_id uuid REFERENCES rounds(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS external_api_criterion_id uuid REFERENCES scoring_criteria(id) ON DELETE SET NULL;
