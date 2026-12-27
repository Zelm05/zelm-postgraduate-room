import type { H3Event } from 'h3'
import type { D1DatabaseLike } from '~/types/content'
import { RATE_LIMIT_RULES } from './rate-limit-rules'

// m14634 阶段 3：惰性清理过期行（D1）。
// 不新增表、不加迁移：只删除已过期的 sessions 与超出最大限流窗口的 rate_limits 计数行。
// 清理语句为固定常量（不含任何动态拼接的用户输入）；由 getCurrentUser / checkRateLimit 以 ~5% 概率触发，
// 清理失败一律吞掉，绝不影响主流程。

export const CLEANUP_PROBABILITY = 0.05

// 最大限流窗口（ms）：rate_limits.window_start 早于 now - 该值即视为陈旧行
export const MAX_RATE_LIMIT_WINDOW_MS = Math.max(...RATE_LIMIT_RULES.map((r) => r.windowMs))

export const CLEANUP_SQL = {
  sessions: 'DELETE FROM sessions WHERE expires_at < ?',
  rateLimits: 'DELETE FROM rate_limits WHERE window_start < ?',
} as const

/** 概率开关：random ∈ [0, 1)，严格小于 CLEANUP_PROBABILITY 时触发 */
export function shouldCleanup(random: number = Math.random()): boolean {
  return random < CLEANUP_PROBABILITY
}

/** 执行两条固定 DELETE：sessions.expires_at（ISO 文本）与 rate_limits.window_start（毫秒整数） */
export async function cleanupExpiredRows(db: D1DatabaseLike, now: number = Date.now()): Promise<void> {
  const nowIso = new Date(now).toISOString()
  const rateLimitCutoff = now - MAX_RATE_LIMIT_WINDOW_MS
  await db.prepare(CLEANUP_SQL.sessions).bind(nowIso).run()
  await db.prepare(CLEANUP_SQL.rateLimits).bind(rateLimitCutoff).run()
}

/** 5% 概率惰性清理；任何异常吞掉。random 可注入以便测试概率边界。 */
export async function maybeCleanupExpired(
  event: H3Event,
  db: D1DatabaseLike,
  random: () => number = Math.random,
): Promise<void> {
  void event
  if (!shouldCleanup(random())) return
  try {
    await cleanupExpiredRows(db)
  } catch {
    // 惰性清理失败不影响主流程
  }
}
