import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  CLEANUP_PROBABILITY,
  CLEANUP_SQL,
  MAX_RATE_LIMIT_WINDOW_MS,
  cleanupExpiredRows,
  maybeCleanupExpired,
  shouldCleanup,
} from '../server/utils/cleanup'
import { RATE_LIMIT_RULES } from '../server/utils/rate-limit-rules'
import { isPrivateRobotsPath } from '../constants/routes'

interface Call { sql: string; args: unknown[] }

function createFakeDb(opts: { failOn?: 'sessions' | 'rate_limits' } = {}) {
  const calls: Call[] = []
  const db = {
    prepare(sql: string) {
      return {
        bind(...args: unknown[]) {
          return {
            run: async () => {
              if ((opts.failOn === 'sessions' && sql.includes('sessions')) || (opts.failOn === 'rate_limits' && sql.includes('rate_limits'))) {
                throw new Error('D1_ERROR')
              }
              calls.push({ sql, args })
              return { success: true }
            },
          }
        },
      }
    },
  }
  return { db: db as unknown as Parameters<typeof cleanupExpiredRows>[0], calls }
}

const event = {} as unknown as Parameters<typeof maybeCleanupExpired>[0]

describe('惰性清理过期行（m14634 阶段 3）', () => {
  it('清理 SQL 为固定常量，不含动态拼接', () => {
    expect(CLEANUP_SQL.sessions).toBe('DELETE FROM sessions WHERE expires_at < ?')
    expect(CLEANUP_SQL.rateLimits).toBe('DELETE FROM rate_limits WHERE window_start < ?')
    for (const sql of Object.values(CLEANUP_SQL)) {
      expect(sql).not.toContain('$' + '{')
      expect(sql.split('?').length - 1).toBe(1)
    }
    // 清理实现只用 CLEANUP_SQL 常量 + bind 参数，不拼接用户输入
    const src = fs.readFileSync(path.join(fileURLToPath(new URL('..', import.meta.url)), 'server/utils/cleanup.ts'), 'utf8')
    expect(src).not.toMatch(/prepare\(\s*['"`][^'"`]*\$\{/)
  })

  it('过期条件正确：sessions 用 ISO 当前时间，rate_limits 回溯最大窗口', async () => {
    const { db, calls } = createFakeDb()
    const now = 1_800_000_000_000
    await cleanupExpiredRows(db, now)
    expect(calls).toHaveLength(2)
    expect(calls[0].sql).toBe(CLEANUP_SQL.sessions)
    expect(calls[0].args).toEqual([new Date(now).toISOString()])
    expect(calls[1].sql).toBe(CLEANUP_SQL.rateLimits)
    expect(calls[1].args).toEqual([now - MAX_RATE_LIMIT_WINDOW_MS])
    // 最大窗口来自规则表（覆盖所有 limiter 的窗口）
    expect(MAX_RATE_LIMIT_WINDOW_MS).toBe(Math.max(...RATE_LIMIT_RULES.map((r) => r.windowMs)))
    expect(MAX_RATE_LIMIT_WINDOW_MS).toBeGreaterThanOrEqual(10 * 60 * 1000)
  })

  it('概率开关边界：< 0.05 触发，>= 0.05 不触发', () => {
    expect(CLEANUP_PROBABILITY).toBe(0.05)
    expect(shouldCleanup(0)).toBe(true)
    expect(shouldCleanup(0.0499)).toBe(true)
    expect(shouldCleanup(0.05)).toBe(false)
    expect(shouldCleanup(0.5)).toBe(false)
    expect(shouldCleanup(0.9999)).toBe(false)
  })

  it('maybeCleanupExpired：命中概率才执行两条 DELETE；未命中不碰数据库', async () => {
    const { db, calls } = createFakeDb()
    await maybeCleanupExpired(event, db, () => 0.049)
    expect(calls.map((c) => c.sql)).toEqual([CLEANUP_SQL.sessions, CLEANUP_SQL.rateLimits])
    const { db: db2, calls: calls2 } = createFakeDb()
    await maybeCleanupExpired(event, db2, () => 0.05)
    expect(calls2).toHaveLength(0)
  })

  it('清理失败被吞掉，不向调用方抛错', async () => {
    const { db } = createFakeDb({ failOn: 'sessions' })
    await expect(maybeCleanupExpired(event, db, () => 0)).resolves.toBeUndefined()
    const { db: db2, calls: calls2 } = createFakeDb({ failOn: 'rate_limits' })
    await expect(maybeCleanupExpired(event, db2, () => 0)).resolves.toBeUndefined()
    expect(calls2).toHaveLength(1) // 第二条失败即停止，但异常不外抛
  })

  it('getCurrentUser 与 checkRateLimit 均接入 maybeCleanupExpired', () => {
    const root = fileURLToPath(new URL('..', import.meta.url))
    for (const file of ['server/utils/auth.ts', 'server/utils/rate-limit.ts']) {
      const src = fs.readFileSync(path.join(root, file), 'utf8')
      expect(src, file).toContain('await maybeCleanupExpired(event, db)')
    }
  })
})

describe('私域页 robots 对齐（m14634 阶段 3）', () => {
  it('私域前缀 noindex：/admin /settings /me /chat /notifications /tools 及子路径', () => {
    for (const p of ['/admin', '/admin/users', '/settings', '/settings/privacy', '/me', '/me/badges', '/chat', '/chat?conv=1', '/notifications', '/tools', '/tools/pomodoro']) {
      expect(isPrivateRobotsPath(p), p).toBe(true)
    }
  })

  it('公开页 index：/ 与内容页、以及形似但不匹配的路径', () => {
    for (const p of ['/', '/community', '/community/3', '/study-room/life', '/study-room/works/9', '/u/2', '/message', '/adminx', '/settingsx', '/toolsets']) {
      expect(isPrivateRobotsPath(p), p).toBe(false)
    }
  })

  it('layout 用 computed 输出 robots；nuxt.config 静态兜底仍为 index, follow', () => {
    const root = fileURLToPath(new URL('..', import.meta.url))
    const layout = fs.readFileSync(path.join(root, 'layouts/default.vue'), 'utf8')
    expect(layout).toContain("isPrivateRobotsPath(route.path) ? 'noindex, nofollow' : 'index, follow'")
    expect(layout).toMatch(/robots:\s*\(\)\s*=>\s*seoRobots\.value/)
    const config = fs.readFileSync(path.join(root, 'nuxt.config.ts'), 'utf8')
    expect(config).toContain("{ name: 'robots', content: 'index, follow' }")
  })
})
