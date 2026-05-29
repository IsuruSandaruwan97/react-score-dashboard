ALTER TABLE player_field_definitions
  ADD COLUMN IF NOT EXISTS show_in_table boolean NOT NULL DEFAULT true;
