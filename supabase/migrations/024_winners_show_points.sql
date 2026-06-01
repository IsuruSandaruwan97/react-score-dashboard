ALTER TABLE site_config
  ADD COLUMN IF NOT EXISTS winners_show_points boolean NOT NULL DEFAULT true;
