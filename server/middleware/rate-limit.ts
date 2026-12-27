import { getRequestHeader, readBody, type H3Event } from 'h3'
import { getCurrentUser } from '../utils/auth'
import { checkRateLimit } from '../utils/rate-limit'
import { RATE_LIMIT_RULES, rateLimitRuleMatches } from '../utils/rate-limit-rules'

// v3 V3 写接口限流中间件（D-038）：文件名 rate-limit.ts 字典序排在 api-readonly.ts 之后，
// 因此 405（未登记的写方法）优先于 429；只对已登记的写方法与下列路径生效，GET/HEAD 不受影响。
// 阈值：注册 5/h/IP；登录 10/15min/IP + 账号；发帖 20/10min/账号；私信 30/min/账号 + 20/min/IP。

function pathnameOf(event: H3Event): string {
  const raw = event.path || ''
  const q = raw.indexOf('?')
  return q === -1 ? raw : raw.slice(0, q)
}

function bodyNickname(body: unknown): string | undefined {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return undefined
  const raw = (body as Record<string, unknown>).nickname
  return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined
}

// 阶段 5：429 时输出结构化日志（供 Workers Logs 调阈值）；只记录规则元数据与路径，不含 token / cookie / 邮箱等原文
async function enforceRateLimit(
  event: H3Event,
  rule: { id: string; scope: string; windowMs: number; max: number; ipMax?: number },
  account?: number | string,
): Promise<void> {
  try {
    await checkRateLimit(event, rule.scope, { windowMs: rule.windowMs, max: rule.max, ipMax: rule.ipMax }, account)
  } catch (error) {
    if ((error as { statusCode?: number }).statusCode === 429) {
      console.warn(
        JSON.stringify({
          level: 'warn',
          event: 'rate_limit_exceeded',
          ruleId: rule.id,
          scope: rule.scope,
          path: pathnameOf(event),
          status: 429,
        }),
      )
    }
    throw error
  }
}

export default defineEventHandler(async (event) => {
  const path = pathnameOf(event)
  if (!path.startsWith('/api/')) return
  const method = event.method.toUpperCase()

  // 规则表来自 server/utils/rate-limit-rules.ts（与 route-registry 对账测试共用同一份数据）
  const rule = RATE_LIMIT_RULES.find((r) => r.methods.includes(method) && rateLimitRuleMatches(r, path))
  if (!rule) return

  // 登录：按 IP + 昵称账号双维度计数，JSON 体先读昵称
  if (rule.id === 'auth:login') {
    const contentType = (getRequestHeader(event, 'content-type') || '').toLowerCase()
    let nickname: string | undefined
    if (contentType.includes('application/json')) {
      const body = await readBody(event).catch(() => null)
      nickname = bodyNickname(body)
    }
    await enforceRateLimit(event, rule, nickname)
    return
  }
  if (rule.id === 'auth:register') {
    await enforceRateLimit(event, rule)
    return
  }

  // 其余规则一律按账号维度计数：未登录直接放行（由处理器返回 401，不消耗额度）。
  // 例外：带 ipMax 的规则（chat 会话/消息）在未登录时仍按 IP 计数，保持原有行为。
  const userId = (await getCurrentUser(event))?.id
  if (!userId && !rule.ipMax) return

  await enforceRateLimit(event, rule, userId)
})
