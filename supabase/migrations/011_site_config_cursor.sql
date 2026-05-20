alter table site_config
  add column if not exists cursor_tracking_enabled boolean not null default false;
