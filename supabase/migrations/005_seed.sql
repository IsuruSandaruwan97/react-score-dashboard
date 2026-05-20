-- Seed default settings row
insert into settings (id, background_color, scoreboard_count, scoreboard_title)
values (
  '00000000-0000-0000-0000-000000000001',
  '#1a0a0a',
  5,
  'Top Players'
)
on conflict (id) do nothing;
