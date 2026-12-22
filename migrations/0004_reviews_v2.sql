-- Member reviews like a shop's: stars alone are enough, everything else is optional; own reviews can be edited; others can be marked helpful or reported.
-- Additive only: old rows keep their pros/cons text and status.
ALTER TABLE filament_reviews ADD COLUMN body TEXT NOT NULL DEFAULT '';
ALTER TABLE filament_reviews ADD COLUMN nozzle_temp INTEGER;
ALTER TABLE filament_reviews ADD COLUMN speed INTEGER;
ALTER TABLE filament_reviews ADD COLUMN dried TEXT NOT NULL DEFAULT '';
ALTER TABLE filament_reviews ADD COLUMN updated_at INTEGER;
CREATE TABLE IF NOT EXISTS filament_review_votes (
  review_id TEXT NOT NULL, user_id TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (review_id, user_id)
);
CREATE INDEX IF NOT EXISTS filament_review_votes_user_idx ON filament_review_votes (user_id);
CREATE TABLE IF NOT EXISTS filament_review_reports (
  review_id TEXT NOT NULL, user_id TEXT NOT NULL, reason TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, PRIMARY KEY (review_id, user_id)
);
CREATE INDEX IF NOT EXISTS filament_review_reports_user_idx ON filament_review_reports (user_id);
