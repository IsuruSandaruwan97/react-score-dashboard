-- Enable Realtime on required tables
-- Run in Supabase Dashboard or via CLI

-- Enable publication for realtime
alter publication supabase_realtime add table scores;
alter publication supabase_realtime add table score_locks;
alter publication supabase_realtime add table settings;
