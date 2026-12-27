-- 0008_v3_email_verify.sql · v3 V4：改邮箱验证码（docs/DATABASE.md §4.4）
-- 只验证新邮箱：6 位数字码仅存 SHA-256 哈希，10 分钟有效，一次性消费，最多 5 次尝试

CREATE TABLE email_verify_codes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  email       TEXT    NOT NULL,
  code_hash   TEXT    NOT NULL,
  expires_at  TEXT    NOT NULL,
  consumed_at TEXT    NULL,
  attempts    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_email_verify_email ON email_verify_codes (email, id DESC);
