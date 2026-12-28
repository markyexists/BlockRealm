-- The website leaderboard's table, in the D1 database named tower-tantrum. Already made on Cloudflare.
-- For a copy on your own computer:  npx wrangler d1 execute tower-tantrum --local --file cloudflare/leaderboard.sql
CREATE TABLE IF NOT EXISTS scores (code TEXT PRIMARY KEY, name TEXT NOT NULL, level INTEGER NOT NULL, xp INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS scores_rank ON scores (level DESC, xp DESC, updated_at);
