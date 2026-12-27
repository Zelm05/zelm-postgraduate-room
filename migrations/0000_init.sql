-- 0000_init.sql · 六表 + 索引（阶段 6，按 docs/DATABASE.md §2 定稿）
-- 列注释说明：SQLite 不支持列注释，来源规则写在此处
--   works.cover  / resources.url 二选一来源：
--     1) 本地静态相对路径：不带前导 "/"、不含 "images/" 前缀，展示时拼 ASSET_BASE + '/images/' + 值
--     2) 外部外链：以 http:// 或 https:// 开头的完整 URL，原样使用
--   works.cover 允许空串 ''（无封面占位）
-- 种子数据（占位）放 seeds/seed.sql，由阶段 7 执行，不进 migrations。

CREATE TABLE IF NOT EXISTS site_config (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  config_key   TEXT    NOT NULL UNIQUE,
  config_value TEXT    NOT NULL,
  value_type   TEXT    NOT NULL DEFAULT 'string'
               CHECK (value_type IN ('string', 'json', 'number', 'boolean')),
  note         TEXT,
  updated_at   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS checkin_items (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_checkin_items_sort_order ON checkin_items (sort_order);

CREATE TABLE IF NOT EXISTS diaries (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT    NOT NULL,
  date       TEXT    NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  content    TEXT    NOT NULL,
  mood       TEXT    NOT NULL CHECK (mood IN ('happy', 'calm', 'tired', 'low', 'excited')),
  slug       TEXT    NOT NULL UNIQUE
             CHECK (slug GLOB '[a-z0-9]*' AND slug NOT GLOB '*[^a-z0-9-]*'),
  published  INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_diaries_published ON diaries (published);
CREATE INDEX IF NOT EXISTS idx_diaries_date      ON diaries (date);

CREATE TABLE IF NOT EXISTS checkins (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  date       TEXT    NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  item_id    INTEGER NOT NULL REFERENCES checkin_items (id) ON DELETE RESTRICT,
  duration   INTEGER NOT NULL DEFAULT 0 CHECK (duration >= 0),
  note       TEXT    NOT NULL DEFAULT '',
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (date, item_id)
);
CREATE INDEX IF NOT EXISTS idx_checkins_date    ON checkins (date);
CREATE INDEX IF NOT EXISTS idx_checkins_item_id ON checkins (item_id);

CREATE TABLE IF NOT EXISTS resources (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  subject    TEXT    NOT NULL CHECK (subject IN ('math', 'english', 'politics', 'major')),
  title      TEXT    NOT NULL,
  tags       TEXT    NOT NULL DEFAULT '[]' CHECK (json_valid(tags)),
  -- resources.url：外链完整 URL，或站内静态文件相对路径（展示时拼 ASSET_BASE）
  url        TEXT    NOT NULL,
  published  INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_resources_subject   ON resources (subject);
CREATE INDEX IF NOT EXISTS idx_resources_published ON resources (published);

CREATE TABLE IF NOT EXISTS works (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT    NOT NULL,
  description TEXT    NOT NULL DEFAULT '',
  tags        TEXT    NOT NULL DEFAULT '[]' CHECK (json_valid(tags)),
  -- works.cover：本地相对路径（如 covers/work-01.webp，展示时拼 ASSET_BASE + '/images/'）或外链完整 URL；空串=无封面
  cover       TEXT    NOT NULL DEFAULT '',
  published   INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  created_at  TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_works_published ON works (published);
