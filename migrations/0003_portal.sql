-- Portal integration (2026-12). Additive only: no existing table, row or R2 key is changed.
CREATE TABLE IF NOT EXISTS model_details (
  model_id TEXT PRIMARY KEY NOT NULL,
  tags TEXT NOT NULL DEFAULT '',            -- ",tag1,tag2," so a tag can be matched with LIKE '%,tag,%'
  material TEXT NOT NULL DEFAULT '',
  brand_id TEXT NOT NULL DEFAULT '',        -- portal filament brand id
  layer_height TEXT NOT NULL DEFAULT '',
  nozzle TEXT NOT NULL DEFAULT '',
  supports TEXT NOT NULL DEFAULT '',        -- '', none, some, needed
  print_minutes INTEGER,
  filament_g INTEGER,
  print_notes TEXT NOT NULL DEFAULT '',
  remix_of TEXT NOT NULL DEFAULT '',
  size_x REAL, size_y REAL, size_z REAL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS model_files (
  id TEXT PRIMARY KEY NOT NULL, model_id TEXT NOT NULL, filename TEXT NOT NULL, size INTEGER NOT NULL,
  storage_key TEXT NOT NULL, uploaded INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS model_files_model_idx ON model_files (model_id);
CREATE TABLE IF NOT EXISTS model_images (
  id TEXT PRIMARY KEY NOT NULL, model_id TEXT NOT NULL, storage_key TEXT NOT NULL, content_type TEXT NOT NULL,
  size INTEGER NOT NULL, position INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS model_images_model_idx ON model_images (model_id, position);
-- "I printed it": photo + the filament and printer used. Shown after review.
CREATE TABLE IF NOT EXISTS model_makes (
  id TEXT PRIMARY KEY NOT NULL, model_id TEXT NOT NULL, user_id TEXT NOT NULL, body TEXT NOT NULL,
  brand_id TEXT NOT NULL DEFAULT '', material TEXT NOT NULL DEFAULT '', printer TEXT NOT NULL DEFAULT '',
  image_key TEXT NOT NULL DEFAULT '', image_type TEXT NOT NULL DEFAULT '', image_size INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending', created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS model_makes_model_idx ON model_makes (model_id, status);
CREATE INDEX IF NOT EXISTS model_makes_user_idx ON model_makes (user_id);
-- First-party filament reviews written by members. Shown after review.
CREATE TABLE IF NOT EXISTS filament_reviews (
  id TEXT PRIMARY KEY NOT NULL, brand_id TEXT NOT NULL, user_id TEXT NOT NULL, product TEXT NOT NULL,
  material TEXT NOT NULL, printer TEXT NOT NULL DEFAULT '', settings TEXT NOT NULL DEFAULT '',
  score INTEGER NOT NULL, pros TEXT NOT NULL DEFAULT '', cons TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending', created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS filament_reviews_brand_idx ON filament_reviews (brand_id, status);
CREATE INDEX IF NOT EXISTS filament_reviews_user_idx ON filament_reviews (user_id);
CREATE TABLE IF NOT EXISTS moderation_log (
  id TEXT PRIMARY KEY NOT NULL, admin_id TEXT NOT NULL, target_type TEXT NOT NULL, target_id TEXT NOT NULL,
  decision TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL
);
