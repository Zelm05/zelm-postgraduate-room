import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

describe('限流 429 结构化日志（阶段 5）', () => {
  const src = readFileSync(resolve(process.cwd(), 'server/middleware/rate-limit.ts'), 'utf8')

  it('用 console.warn 输出 JSON，含 ruleId/scope/path/status=429', () => {
    expect(src).toMatch(/console\.warn\(/)
    expect(src).toMatch(/JSON\.stringify\(\{/)
    for (const key of ['ruleId', 'scope', 'path', 'status: 429']) expect(src).toContain(key)
  })

  it('只在 429 时记录，且不记录 token/cookie/邮箱等原文', () => {
    expect(src).toMatch(/statusCode\s*===\s*429/)
    expect(src).not.toMatch(/console\.warn\([^)]*(token|cookie|authorization|nickname|email)/i)
    expect(src).not.toMatch(/getRequestHeader\(event,\s*['"]cookie/i)
  })

  it('dead framework files 已删除且 AnnouncementBar 保留', () => {
    const root = resolve(process.cwd())
    for (const f of ['components/FriendItem.vue', 'components/FriendRequestItem.vue', 'server/utils/resend.ts']) {
      expect(() => readFileSync(resolve(root, f)), f).toThrow()
    }
    expect(() => readFileSync(resolve(root, 'components/AnnouncementBar.vue'))).not.toThrow()
  })

  it('smoke 直接 spawn node 真实进程，不再 shell:true', () => {
    const smoke = readFileSync(resolve(process.cwd(), 'scripts/smoke.mjs'), 'utf8')
    expect(smoke).toMatch(/wrangler-dist\/cli\.js/)
    expect(smoke).toMatch(/process\.execPath/)
    expect(smoke).toMatch(/shell:\s*false/)
    expect(smoke).not.toMatch(/wrangler\.cmd/)
    expect(smoke).toMatch(/taskkill/)
  })
})
