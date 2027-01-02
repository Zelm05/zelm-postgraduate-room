-- 0015_v11_f4.sql · v11（D-055）：F4 工具云同步与帖子举报
-- 新增 user_tools（每用户每工具一行 JSON 载荷）与 reports（举报单）两张表；0000–0014 保持原样不动。

CREATE TABLE IF NOT EXISTS user_tools (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tool_key TEXT NOT NULL CHECK (tool_key IN ('todo', 'week', 'pomodoro', 'stopwatch', 'breathing', 'countdown')),
  payload TEXT NOT NULL CHECK (json_valid(payload)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, tool_key)
);
CREATE INDEX IF NOT EXISTS idx_user_tools_user ON user_tools (user_id, tool_key);

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_type TEXT NOT NULL CHECK (target_type IN ('post', 'comment')),
  target_id INTEGER NOT NULL,
  reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (length(reason) BETWEEN 1 AND 500),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'dismissed')),
  handled_by INTEGER NULL REFERENCES users(id),
  handled_at TEXT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_target ON reports (target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_reports_reporter ON reports (reporter_id, created_at DESC);
