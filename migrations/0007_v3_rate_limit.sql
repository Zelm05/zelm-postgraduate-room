-- 0007_v3_rate_limit.sql · v3 V3（D-038）：写接口固定窗口限流计数表
-- 按 key（scope:ip:<ip> / scope:uid:<account>）记录固定窗口内的命中次数；窗口过期即重置。
-- 过期行不主动清理（读取时按 window_start 判断过期并原地重置），表体积受 key 基数约束。

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits(window_start);
