-- 0006_v3_content_ownership.sql · v3 V2（D-037）：diaries / resources / works 归属 + 可见性
-- 三表各加 user_id（历史行回填为 1 = 站长）与 is_public（默认 0 = 仅自己可见）。
-- SQLite 限制说明：
--   1) ALTER TABLE ADD COLUMN 不允许「NOT NULL 且带非 NULL 默认值」的 REFERENCES 列（SQLITE_ERROR），
--      也不支持给既有列追加 CHECK；为不重建三表、不破坏线上已有数据，user_id 以 REFERENCES ... ON DELETE CASCADE
--      加列（可空），随即回填 user_id = 1；非空由查询层与 API 校验强制（写接口一律显式写 user_id）。
--   2) is_public 的 0/1 取值同样由查询层与 API 校验强制（不加 CHECK）。

ALTER TABLE diaries ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE diaries ADD COLUMN is_public INTEGER NOT NULL DEFAULT 0;
ALTER TABLE resources ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE resources ADD COLUMN is_public INTEGER NOT NULL DEFAULT 0;
ALTER TABLE works ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE works ADD COLUMN is_public INTEGER NOT NULL DEFAULT 0;

UPDATE diaries SET user_id = 1 WHERE user_id IS NULL;
UPDATE resources SET user_id = 1 WHERE user_id IS NULL;
UPDATE works SET user_id = 1 WHERE user_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_diaries_owner ON diaries(user_id);
CREATE INDEX IF NOT EXISTS idx_diaries_public ON diaries(published, is_public);
CREATE INDEX IF NOT EXISTS idx_resources_owner ON resources(user_id);
CREATE INDEX IF NOT EXISTS idx_resources_public ON resources(published, is_public);
CREATE INDEX IF NOT EXISTS idx_works_owner ON works(user_id);
CREATE INDEX IF NOT EXISTS idx_works_public ON works(published, is_public);
