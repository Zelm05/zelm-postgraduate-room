-- 0013_v9_privacy.sql · v9（D-047）：个人隐私四开关（默认全部公开=1）
-- 只新增列，不改 0000–0012；SQLite ADD COLUMN 带 DEFAULT 1 无需回填。
ALTER TABLE users ADD COLUMN show_profile INTEGER NOT NULL DEFAULT 1 CHECK (show_profile IN (0, 1));
ALTER TABLE users ADD COLUMN show_diaries INTEGER NOT NULL DEFAULT 1 CHECK (show_diaries IN (0, 1));
ALTER TABLE users ADD COLUMN show_resources INTEGER NOT NULL DEFAULT 1 CHECK (show_resources IN (0, 1));
ALTER TABLE users ADD COLUMN show_works INTEGER NOT NULL DEFAULT 1 CHECK (show_works IN (0, 1));
