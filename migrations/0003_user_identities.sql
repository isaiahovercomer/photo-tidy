CREATE TABLE IF NOT EXISTS user_identities (
  provider TEXT NOT NULL CHECK (provider IN ('google', 'line')),
  provider_user_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email TEXT,
  display_name TEXT,
  avatar_url TEXT,
  linked_at INTEGER NOT NULL,
  last_login_at INTEGER NOT NULL,
  PRIMARY KEY (provider, provider_user_id)
);
CREATE INDEX IF NOT EXISTS idx_user_identities_user ON user_identities(user_id);
INSERT OR IGNORE INTO user_identities (provider, provider_user_id, user_id, email, display_name, avatar_url, linked_at, last_login_at)
SELECT provider, provider_user_id, id, email, display_name, avatar_url, created_at, last_active_at FROM users;
