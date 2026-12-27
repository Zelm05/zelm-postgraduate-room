-- 0012_v8_nickname_unique.sql · v8：昵称作为登录标识，加唯一索引兜底并发注册
-- 既有数据里昵称均不重复（站长 Zelm / 阿柚 / 小满 / 南栀）；索引失败即说明存在重复昵称需人工处理。
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_nickname ON users (nickname);
