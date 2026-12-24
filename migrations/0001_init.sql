CREATE TABLE users (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('google', 'line')),
  provider_user_id TEXT NOT NULL,
  email TEXT,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  created_at INTEGER NOT NULL,
  last_active_at INTEGER NOT NULL,
  UNIQUE(provider, provider_user_id)
);
CREATE TABLE operation_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  folder_name TEXT NOT NULL,
  op_type TEXT NOT NULL CHECK (op_type IN ('dedup', 'faces', 'exif', 'restore', 'manual')),
  summary_json TEXT NOT NULL,
  entries_json TEXT NOT NULL,
  item_count INTEGER NOT NULL DEFAULT 0,
  total_bytes INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_op_sessions_user_time ON operation_sessions(user_id, created_at DESC);
