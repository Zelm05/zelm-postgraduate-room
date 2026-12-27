import { createError, getRequestIP, setResponseHeader, type H3Event } from 'h3'
import { getDb } from './db'
import { maybeCleanupExpired } from './cleanup'

// v3 V3 写接口限流（D-038）：D1 固定窗口计数，零新增依赖。
// key 形如 scope:ip:<ip> / scope:uid:<account>；UPSERT 原子自增，超限抛 429 并带 Retry-After（秒）。
// account 可为数字用户 id，也可为登录接口的小写邮箱字符串。

export interface RateLimitRule {
  windowMs: number
  /** 账号维度（或仅 IP 维度时）的窗口上限 */
  max: number
  /** 仅 IP 维度的上限；缺省与 max 相同（两者不同时用，如私信：账号 30/分钟、IP 20/分钟） */
  ipMax?: number
}

interface RateLimitRow {
  count: number
  window_start: number
}

function retryAfterSeconds(windowStart: number, windowMs: number, now: number): number {
  const remaining = windowStart + windowMs - now
  return Math.max(1, Math.ceil(remaining / 1000))
}

async function hit(db: ReturnType<typeof getDb>, key: string, windowMs: number, now: number): Promise<RateLimitRow> {
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, count, window_start) VALUES (?, 1, ?)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN ? - window_start >= ? THEN 1 ELSE count + 1 END,
         window_start = CASE WHEN ? - window_start >= ? THEN ? ELSE window_start END
       RETURNING count, window_start`,
    )
    .bind(key, now, now, windowMs, now, windowMs, now)
    .first<RateLimitRow>()
  if (!row) throw new Error('rate limit upsert failed')
  return row
}

// 按 IP 限流；account 存在时再叠加一档账号维度（两档都计数，任一超限即 429）
export async function checkRateLimit(
  event: H3Event,
  scope: string,
  rule: RateLimitRule,
  account?: number | string,
): Promise<void> {
  const db = getDb(event)
  const now = Date.now()

  // 阶段 3：惰性清理过期 sessions / rate_limits（5% 概率，失败吞掉）
  await maybeCleanupExpired(event, db)

  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  const checks: Array<{ key: string; max: number }> = [{ key: scope + ':ip:' + ip, max: rule.ipMax ?? rule.max }]
  const accountKey = typeof account === 'string' ? account.trim().toLowerCase() : account
  if (accountKey !== undefined && accountKey !== '') {
    checks.push({ key: scope + ':uid:' + accountKey, max: rule.max })
  }

  let worstRetry = 0
  for (const item of checks) {
    const row = await hit(db, item.key, rule.windowMs, now)
    if (row.count > item.max) {
      worstRetry = Math.max(worstRetry, retryAfterSeconds(Number(row.window_start), rule.windowMs, now))
    }
  }
  if (worstRetry > 0) {
    setResponseHeader(event, 'Retry-After', worstRetry)
    throw createError({ statusCode: 429, statusMessage: 'Too Many Requests', message: '操作过于频繁，请稍后再试' })
  }
}
