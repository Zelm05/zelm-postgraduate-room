-- 0009_v4_resource_subjects.sql · v4（D-041）：资料科目改为 政治 / 英语 / 数学 / 专业课
-- 重建 resources 表（SQLite 不能改 CHECK）：旧值 stats → math、cs408 → major 映射迁移；
-- 原样保留 0006 的内容归属列（user_id REFERENCES users(id) ON DELETE CASCADE、is_public DEFAULT 0）、
-- 原有字段（tags json_valid、published 0/1、created_at 默认值）与 4 个索引
-- （idx_resources_subject / idx_resources_published / idx_resources_owner / idx_resources_public）。

CREATE TABLE resources_v4 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject TEXT NOT NULL CHECK (subject IN ('politics', 'english', 'math', 'major')),
  title TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags)),
  url TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  is_public INTEGER NOT NULL DEFAULT 0
);

INSERT INTO resources_v4 (id, subject, title, tags, url, published, created_at, user_id, is_public)
SELECT
  id,
  CASE subject WHEN 'stats' THEN 'math' WHEN 'cs408' THEN 'major' ELSE subject END,
  title,
  tags,
  url,
  published,
  created_at,
  COALESCE(user_id, 1),
  is_public
FROM resources;

DROP TABLE resources;

ALTER TABLE resources_v4 RENAME TO resources;

CREATE INDEX IF NOT EXISTS idx_resources_subject ON resources(subject);
CREATE INDEX IF NOT EXISTS idx_resources_published ON resources(published);
CREATE INDEX IF NOT EXISTS idx_resources_owner ON resources(user_id);
CREATE INDEX IF NOT EXISTS idx_resources_public ON resources(published, is_public);
