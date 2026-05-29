ALTER TABLE site_config
  ADD COLUMN IF NOT EXISTS scoreboard_theme text NOT NULL DEFAULT 'default',
  ADD COLUMN IF NOT EXISTS scoreboard_mode text NOT NULL DEFAULT 'auto',
  ADD COLUMN IF NOT EXISTS scoreboard_start_iso text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS scoreboard_streams jsonb NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS scoreboard_created_at_ms bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS winners_event_id uuid REFERENCES events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS winners_count integer NOT NULL DEFAULT 10,
  ADD COLUMN IF NOT EXISTS winners_confetti boolean NOT NULL DEFAULT true;
