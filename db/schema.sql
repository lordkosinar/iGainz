CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code_hash TEXT NOT NULL UNIQUE,
  is_admin INTEGER NOT NULL DEFAULT 0,
  settings TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS workouts (
  user_id TEXT NOT NULL,
  id TEXT NOT NULL,
  date TEXT NOT NULL,
  title TEXT NOT NULL,
  intensity TEXT NOT NULL DEFAULT '',
  exercises TEXT NOT NULL,
  rev TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, id)
);
CREATE TABLE IF NOT EXISTS workout_versions (
  user_id TEXT NOT NULL,
  workout_id TEXT NOT NULL,
  rev TEXT NOT NULL,
  date TEXT NOT NULL,
  title TEXT NOT NULL,
  intensity TEXT NOT NULL,
  exercises TEXT NOT NULL,
  replaced_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_versions ON workout_versions (user_id, workout_id);
CREATE TABLE IF NOT EXISTS sheet_archive (
  user_id TEXT NOT NULL,
  row_no INTEGER NOT NULL,
  raw TEXT NOT NULL,
  PRIMARY KEY (user_id, row_no)
);
CREATE TABLE IF NOT EXISTS chat_usage (
  user_id TEXT NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);
CREATE TABLE IF NOT EXISTS reviews (
  user_id TEXT NOT NULL,
  workout_id TEXT NOT NULL,
  rev TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, workout_id)
);
CREATE TABLE IF NOT EXISTS app_files (
  path TEXT NOT NULL,
  part INTEGER NOT NULL,
  type TEXT NOT NULL,
  body BLOB NOT NULL,
  PRIMARY KEY (path, part)
);
