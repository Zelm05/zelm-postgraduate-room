-- 0002_v2_auth.sql · v2 R2：认证域 users / sessions（docs/DATABASE.md §4）
-- 既有 6 表与 0000/0001 保持不动；本文件只新增表。

CREATE TABLE users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  password_salt TEXT    NOT NULL,
  password_iter INTEGER NOT NULL DEFAULT 100000,
  nickname      TEXT    NOT NULL CHECK (length(nickname) BETWEEN 1 AND 20),
  avatar_url    TEXT    NOT NULL DEFAULT '',
  bio           TEXT    NOT NULL DEFAULT '' CHECK (length(bio) <= 200),
  signature     TEXT    NOT NULL DEFAULT '' CHECK (length(signature) <= 60),
  target_school TEXT    NOT NULL DEFAULT '',
  target_major  TEXT    NOT NULL DEFAULT '',
  role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('owner', 'admin', 'user')),
  status        TEXT    NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'banned', 'deleted')),
  created_at    TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at TEXT    NULL
);
CREATE INDEX IF NOT EXISTS idx_users_role   ON users (role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users (status);

CREATE TABLE sessions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash   TEXT    NOT NULL UNIQUE,
  expires_at   TEXT    NOT NULL,
  created_at   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ip           TEXT    NOT NULL DEFAULT '',
  user_agent   TEXT    NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_sessions_user      ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires   ON sessions (expires_at);
CREATE INDEX IF NOT EXISTS idx_sessions_last_seen ON sessions (last_seen_at);
