-- 0004_v2_social_chat.sql · v2 R2：社交/私信/通知（docs/DATABASE.md §6–§8）
-- friendships / friend_requests / banned_users / conversations / conversation_members / messages / notifications

CREATE TABLE friendships (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_a_id  INTEGER NOT NULL REFERENCES users(id),
  user_b_id  INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (user_a_id < user_b_id),
  UNIQUE (user_a_id, user_b_id)
);
CREATE INDEX IF NOT EXISTS idx_friendships_a ON friendships (user_a_id);
CREATE INDEX IF NOT EXISTS idx_friendships_b ON friendships (user_b_id);

CREATE TABLE friend_requests (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  from_user_id INTEGER NOT NULL REFERENCES users(id),
  to_user_id   INTEGER NOT NULL REFERENCES users(id),
  message      TEXT    NOT NULL DEFAULT '',
  status       TEXT    NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (from_user_id <> to_user_id)
);
CREATE INDEX IF NOT EXISTS idx_friend_requests_to   ON friend_requests (to_user_id, status);
CREATE INDEX IF NOT EXISTS idx_friend_requests_from ON friend_requests (from_user_id, status);

CREATE TABLE banned_users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL REFERENCES users(id),
  target_user_id INTEGER NULL REFERENCES users(id),
  reason         TEXT    NOT NULL DEFAULT '',
  created_at     TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at     TEXT    NULL
);
CREATE INDEX IF NOT EXISTS idx_banned_user   ON banned_users (user_id);
CREATE INDEX IF NOT EXISTS idx_banned_target ON banned_users (target_user_id);

CREATE TABLE conversations (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  created_by      INTEGER NOT NULL REFERENCES users(id),
  last_message_id INTEGER NULL,
  last_message_at TEXT    NULL,
  created_at      TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  pair_key        TEXT    NOT NULL UNIQUE
);
CREATE INDEX IF NOT EXISTS idx_conversations_last ON conversations (last_message_at DESC);

CREATE TABLE conversation_members (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id      INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_read_message_id INTEGER NOT NULL DEFAULT 0,
  unread_count         INTEGER NOT NULL DEFAULT 0,
  joined_at            TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (conversation_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_conv_members_user ON conversation_members (user_id, conversation_id);

CREATE TABLE messages (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id       INTEGER NOT NULL REFERENCES users(id),
  body            TEXT    NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
  type            TEXT    NOT NULL DEFAULT 'text' CHECK (type IN ('text', 'system')),
  created_at      TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at         TEXT    NULL,
  deleted_at      TEXT    NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_conv   ON messages (conversation_id, id);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages (sender_id);

CREATE TABLE notifications (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actor_id   INTEGER NULL REFERENCES users(id),
  type       TEXT    NOT NULL CHECK (type IN ('friend_request', 'friend_accepted', 'comment', 'like', 'favorite', 'system', 'admin')),
  title      TEXT    NOT NULL,
  content    TEXT    NOT NULL DEFAULT '',
  link       TEXT    NOT NULL DEFAULT '',
  is_read    INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, is_read, created_at DESC);
