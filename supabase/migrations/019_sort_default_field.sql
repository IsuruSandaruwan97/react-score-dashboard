ALTER TABLE player_field_definitions
  ADD COLUMN IF NOT EXISTS is_sort_default boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS sort_default_direction text NOT NULL DEFAULT 'asc' CHECK (sort_default_direction IN ('asc', 'desc'));
