import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { AUTH_WRITE_ROUTES, WRITE_ROUTE_TEMPLATES } from '../server/utils/write-route-registry'
import { RATE_LIMIT_RULES } from '../server/utils/rate-limit-rules'
import { auditRouteRegistry, samplePathForTemplate, scanApiHandlers } from '../server/utils/route-registry'

const root = fileURLToPath(new URL('..', import.meta.url))
const handlers = scanApiHandlers(path.join(root, 'server/api'), root)
const audit = auditRouteRegistry({ handlers, authWriteRoutes: AUTH_WRITE_ROUTES, writeTemplates: WRITE_ROUTE_TEMPLATES, rateLimitRules: RATE_LIMIT_RULES })

describe('API 路由登记表对账（m14200 阶段 A）', () => {
  it('扫描到 83 个 handler，写 handler 全部命中白名单', () => {
    expect(handlers.length).toBe(83)
    expect(audit.writeHandlers.length).toBe(49)
    expect(audit.unregisteredWriteHandlers).toEqual([])
  })

  it('白名单无死规则、认证白名单方法均为 POST', () => {
    expect(audit.deadWhitelistRules).toEqual([])
    expect(audit.mismatchedAuthRules).toEqual([])
  })

  it('限流表每条规则都命中真实 handler', () => {
    expect(audit.deadRateLimitRules).toEqual([])
  })

  it('剩余未限流写 handler 仅为 admin 系列与 logout 豁免（集合比较）', () => {
    // 阶段 1（m14544）：内容/评论/点赞收藏/好友黑名单/通知已读/个人资料 22 个写接口补上限流；
    // admin 系列（5）与 POST /api/auth/logout 保留豁免，清单变化必须显式更新本断言
    expect(new Set(audit.uncoveredWriteHandlers)).toEqual(new Set([
      "POST /api/admin/content/:id/delete",
      "POST /api/admin/site-config",
      "POST /api/admin/users/:id/delete",
      "POST /api/admin/users/:id/role",
      "POST /api/admin/users/:id/status",
      "POST /api/admin/reports/:id/status",
      "POST /api/auth/logout",
    ]))
  })

  it('阶段 1 新规则均命中真实 handler（按规则 id 断言命中数）', () => {
    const byId = new Map(RATE_LIMIT_RULES.map((r) => [r.id, r]))
    const matchesCount = (id: string) => {
      const rule = byId.get(id)
      expect(rule, id).toBeTruthy()
      return handlers.filter((h) => rule!.methods.includes(h.method) && (rule!.match.kind === 'path'
        ? samplePathForTemplate(h.path) === rule!.match.value
        : new RegExp(rule!.match.source).test(samplePathForTemplate(h.path)))).length
    }
    expect(matchesCount('content:write')).toBe(9)       // diaries/resources/works：POST + PUT + DELETE
    expect(matchesCount('comments:write')).toBe(2)     // 评论创建 + 删除
    expect(matchesCount('reactions:write')).toBe(2)    // like + favorite
    expect(matchesCount('friend-requests:write')).toBe(3) // 发起 + accept + reject
    expect(matchesCount('friends:remove')).toBe(1)
    expect(matchesCount('blacklist:write')).toBe(2)    // 加入 + 移除
    expect(matchesCount('notifications:read')).toBe(2) // 单条已读 + 全部已读
    expect(matchesCount('me:profile')).toBe(1)
    expect(matchesCount('me:delete')).toBe(1) // 阶段 10 账号注销
    expect(matchesCount('admin-announcements:write')).toBe(4) // 新增 + 更新 + 删除 + 启停
    // 新规则不误伤 admin 与 logout
    const adminLogout = ['POST /api/admin/content/:id/delete', 'POST /api/admin/site-config', 'POST /api/admin/users/:id/delete', 'POST /api/admin/users/:id/role', 'POST /api/admin/users/:id/status', 'POST /api/admin/reports/:id/status', 'POST /api/auth/logout']
    for (const key of adminLogout) expect(audit.uncoveredWriteHandlers).toContain(key)
  })

  it('阶段 1 五类规则的阈值符合任务书（窗口/次数）', () => {
    const byId = new Map(RATE_LIMIT_RULES.map((r) => [r.id, r]))
    const TEN_MIN = 10 * 60 * 1000
    for (const id of ['content:write', 'comments:write', 'friend-requests:write', 'friends:remove', 'blacklist:write', 'me:profile']) {
      expect(byId.get(id)!.windowMs, id).toBe(TEN_MIN)
      expect(byId.get(id)!.max, id).toBe(30)
    }
    expect(byId.get('admin-announcements:write')!.windowMs).toBe(TEN_MIN)
    expect(byId.get('admin-announcements:write')!.max).toBe(60)
    expect(byId.get('me:delete')!.windowMs).toBe(TEN_MIN)
    expect(byId.get('me:delete')!.max).toBe(3)
    for (const id of ['reactions:write', 'notifications:read']) {
      expect(byId.get(id)!.windowMs, id).toBe(60 * 1000)
      expect(byId.get(id)!.max, id).toBe(60)
    }
  })

  it('中间件直接复用登记表（无第二份手工清单）', () => {
    const readonly = fs.readFileSync(path.join(root, 'server/middleware/api-readonly.ts'), 'utf8')
    const rateLimit = fs.readFileSync(path.join(root, 'server/middleware/rate-limit.ts'), 'utf8')
    expect(readonly).toContain("from '../utils/write-route-registry'")
    expect(readonly).not.toMatch(/const\s+WRITE_ROUTE_TEMPLATES/)
    expect(rateLimit).toContain("from '../utils/rate-limit-rules'")
    expect(rateLimit).not.toMatch(/pathname\s*===\s*'\/api\/auth\/register'/)
  })
})
