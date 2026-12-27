-- 0001_subject_enum.sql · 阶段 14：资料科目枚举改为「统计」「408」（docs/DECISIONS.md D-020）
-- SQLite 不能改 CHECK，按官方建议重建 resources 表（建新表 → 拷贝 → 删旧表 → 改名 → 重建索引）。
-- 旧枚举下的行只有占位种子数据，新枚举无法映射旧值，故不保留数据；种子由 seeds/seed.sql 重建。
-- 注意：PRAGMA foreign_keys 在 D1 迁移事务中默认开启；resources 无外键引用其他表，可直接 DROP。

DROP TABLE IF EXISTS resources;

CREATE TABLE resources (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  subject    TEXT    NOT NULL CHECK (subject IN ('stats', 'cs408')),
  title      TEXT    NOT NULL,
  tags       TEXT    NOT NULL DEFAULT '[]' CHECK (json_valid(tags)),
  -- resources.url：外链完整 URL，或站内静态文件相对路径（展示时拼 ASSET_BASE）
  url        TEXT    NOT NULL,
  published  INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_resources_subject   ON resources (subject);
CREATE INDEX IF NOT EXISTS idx_resources_published ON resources (published);
