-- 0005_v2_features.sql · v2 R2：彩蛋/勋章/公告（docs/DATABASE.md §9–§12）
-- time_capsules / tree_holes / badges / user_badges / announcements

CREATE TABLE time_capsules (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id),
  title      TEXT    NOT NULL CHECK (length(title) BETWEEN 1 AND 80),
  content    TEXT    NOT NULL,
  open_at    TEXT    NOT NULL,
  is_public  INTEGER NOT NULL DEFAULT 0 CHECK (is_public IN (0, 1)),
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_capsules_user   ON time_capsules (user_id, open_at);
CREATE INDEX IF NOT EXISTS idx_capsules_public ON time_capsules (is_public, open_at DESC);

CREATE TABLE tree_holes (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  author_id      INTEGER NOT NULL REFERENCES users(id),
  anonymous_name TEXT    NOT NULL DEFAULT '',
  content        TEXT    NOT NULL CHECK (length(content) BETWEEN 1 AND 2000),
  mood           TEXT    NOT NULL DEFAULT 'calm' CHECK (mood IN ('happy', 'calm', 'tired', 'low', 'excited')),
  visible        INTEGER NOT NULL DEFAULT 1 CHECK (visible IN (0, 1)),
  reply_count    INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_tree_holes_visible ON tree_holes (visible, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tree_holes_author  ON tree_holes (author_id, created_at DESC);

CREATE TABLE badges (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  code            TEXT    NOT NULL UNIQUE,
  name            TEXT    NOT NULL,
  description     TEXT    NOT NULL DEFAULT '',
  icon            TEXT    NOT NULL DEFAULT '🏅',
  condition_type  TEXT    NOT NULL DEFAULT 'manual' CHECK (condition_type IN ('manual', 'checkin_streak', 'post_count', 'like_received')),
  condition_value INTEGER NOT NULL DEFAULT 0,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_badges (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_id   INTEGER NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  awarded_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  awarded_by INTEGER NULL REFERENCES users(id),
  UNIQUE (user_id, badge_id)
);
CREATE INDEX IF NOT EXISTS idx_user_badges_user ON user_badges (user_id);

CREATE TABLE announcements (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT    NOT NULL,
  content    TEXT    NOT NULL,
  pinned     INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
  active     INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  author_id  INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_announcements_active ON announcements (active, pinned DESC, created_at DESC);
