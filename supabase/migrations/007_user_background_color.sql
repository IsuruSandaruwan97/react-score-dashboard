-- Migration: add per-user background_color preference to the user table
-- Background color is no longer a global setting — each user picks their own theme.

alter table "user" add column if not exists background_color text;
