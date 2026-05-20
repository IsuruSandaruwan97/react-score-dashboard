alter table site_config
  add column if not exists login_headline text not null default 'Score every block.
Crown every champion.',
  add column if not exists login_subtext text not null default 'The admin command center for your community''s Minecraft tournaments. Multi-round scoring, real-time leaderboards, and audit-ready event records.';
