-- Add is_primary flag to player_field_definitions.
-- Exactly one field per event may be primary (used as the player display name).
-- A partial unique index enforces the one-primary-per-event constraint at the DB level.

alter table player_field_definitions
  add column if not exists is_primary boolean not null default false;

create unique index if not exists uq_player_field_primary_per_event
  on player_field_definitions (event_id)
  where is_primary = true;
