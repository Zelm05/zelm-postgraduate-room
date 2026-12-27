-- 0011_v7_email_captcha.sql · v7（D-045）：改邮箱改用人机验证（SVG 图形验证码），不再发送邮件验证码
CREATE TABLE IF NOT EXISTS human_checks (
  id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_human_checks_expires ON human_checks(expires_at);
