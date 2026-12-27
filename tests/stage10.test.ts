import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  PUBLIC_FEED_KEYWORD_MAX,
  PUBLIC_FEED_KINDS,
  escapeLikePattern,
  listPublicFeed,
} from '../queries/publicFeed'
import { POST_TABS } from '../queries/posts'
import {
  EXPORT_PROFILE_COLUMNS,
  collectUserContentForCleanup,
  collectUserExport,
  deleteUserAccount,
} from '../queries/account'
import type { D1DatabaseLike } from '../types/content'

const root = fileURLToPath(new URL('..', import.meta.url))

interface Call { sql: string; args: unknown[] }

function createLogDb(options: { first?: unknown; all?: unknown[]; changes?: number } = {}) {
  const calls: Call[] = []
  const db = {
    prepare(sql: string) {
      const stmt = {
        _args: [] as unknown[],
        bind(...args: unknown[]) { this._args = args; return this },
        async first<T>() {
          calls.push({ sql, args: this._args })
          return (options.first ?? null) as unknown as T
        },
        async all<T>() {
          calls.push({ sql, args: this._args })
          return { results: (options.all ?? []) as unknown as T[] }
        },
        async run() {
          calls.push({ sql, args: this._args })
          return { meta: { changes: options.changes ?? 1 } }
        },
      }
      return stmt
    },
  }
  return { db: db as unknown as D1DatabaseLike, calls }
}

const FORBIDDEN_PATTERN = /token_hash|password_hash|password_salt|sessions/i

describe('阶段 10 公开流契约：kind / q', () => {
  it('kind 只接受 diary/resource/work，非法值让查询层抛错', async () => {
    expect([...PUBLIC_FEED_KINDS]).toEqual(['diary', 'resource', 'work'])
    const { db } = createLogDb({ first: { total: 0 } })
    await expect(listPublicFeed(db, 1, 10, { kind: 'post' as never })).rejects.toThrow(/kind/)
  })

  it('escapeLikePattern 转义 % _ \\，LIKE 片段显式 ESCAPE', () => {
    expect(escapeLikePattern('100%_a\\b')).toBe('100\\%\\_a\\\\b')
    const source = fs.readFileSync(path.join(root, 'queries/publicFeed.ts'), 'utf8')
    expect(source).toMatch(/LIKE \? ESCAPE '\\\\'/)
    expect(source).not.toMatch(/LIKE '%'\s*\+/)
  })

  it('kind=diary 只查 diaries 一张表，q 绑定转义后的参数且按 ? 占位', async () => {
    const { db, calls } = createLogDb({ first: { total: 0 } })
    await listPublicFeed(db, 1, 10, { kind: 'diary', q: '50%_off' })
    const count = calls[0]!
    expect(count.sql).toContain('FROM diaries d')
    expect(count.sql).not.toContain('FROM resources r')
    expect(count.sql).not.toContain('FROM works w')
    expect(count.sql).toContain('d.title LIKE ? ESCAPE')
    expect(count.sql).toContain('d.content LIKE ? ESCAPE')
    // 注入字符只作为绑定参数存在、绝不拼接进 SQL 文本
    expect(count.sql).not.toContain('50%')
    expect(count.args).toEqual(['%50\\%\\_off%', '%50\\%\\_off%'])
    expect(count.sql.match(/\?/g)?.length).toBe(count.args.length)
  })

  it('无 kind 无 q 时三表聚合且不带 LIKE；q 截断到 60 字', async () => {
    const { db, calls } = createLogDb({ first: { total: 0 } })
    await listPublicFeed(db, 1, 10, {})
    expect(calls[0]!.sql).toContain('FROM diaries d')
    expect(calls[0]!.sql).toContain('FROM resources r')
    expect(calls[0]!.sql).toContain('FROM works w')
    expect(calls[0]!.sql).not.toContain('LIKE')
    expect(calls[0]!.args).toEqual([])

    const longQ = createLogDb({ first: { total: 0 } })
    await listPublicFeed(longQ.db, 1, 10, { q: 'x'.repeat(PUBLIC_FEED_KEYWORD_MAX + 20) })
    expect(longQ.calls[0]!.args[0]).toBe('%' + 'x'.repeat(PUBLIC_FEED_KEYWORD_MAX) + '%')
  })
})

describe('阶段 10 POST_TABS 收敛：tab=public 槽位已移除', () => {
  it('POST_TABS 只含 latest/hot/mine', () => {
    expect([...POST_TABS]).toEqual(['latest', 'hot', 'mine'])
    expect((POST_TABS as readonly string[]).includes('public')).toBe(false)
  })

  it('posts API 源码不再返回空页、传 tab=public 走 tab 不合法 400', () => {
    const source = fs.readFileSync(path.join(root, 'server/api/posts/index.get.ts'), 'utf8')
    expect(source).not.toContain("tab === 'public'")
    expect(source).toContain('badRequest')
    expect(source).toContain('POST_TABS.includes')
  })
})

describe('阶段 10 导出：只含本人数据与显式列白名单', () => {
  it('collectUserExport 查询全部按 user_id/author_id 限定，且不含敏感列为字面量', async () => {
    const { db, calls } = createLogDb({ first: null, all: [] })
    const result = await collectUserExport(db, 7)
    expect(result).toMatchObject({ profile: null, diaries: [], resources: [], works: [], posts: [], comments: [], tool_shortcuts: [], notifications: [] })
    expect(typeof result.exported_at).toBe('string')
    expect(calls.length).toBe(8)
    for (const call of calls) {
      expect(call.sql).not.toMatch(FORBIDDEN_PATTERN)
      expect(call.sql).not.toContain('password_hash')
      expect(call.sql).not.toContain('token_hash')
      expect(call.sql).not.toContain('sessions')
    }
    // 每条非 profile 查询都绑定当前用户 id
    expect(calls.filter((c) => !c.sql.includes('FROM users')).every((c) => c.args.length === 1 && c.args[0] === 7)).toBe(true)
    expect(calls[0]!.sql).not.toContain('password')
    expect(EXPORT_PROFILE_COLUMNS).not.toMatch(/password|token|session/i)
  })

  it('tags 字段在导出里解析为数组，空表返回空数组', async () => {
    const { db } = createLogDb({ all: [] })
    const result = await collectUserExport(db, 3)
    expect(Array.isArray(result.resources)).toBe(true)
    expect(Array.isArray(result.diaries)).toBe(true)
  })
})

describe('阶段 10 注销：status=deleted + 吊销会话 + 附件清理路径', () => {
  it('collectUserContentForCleanup 汇总五类内容（含资料链接与作品封面）', async () => {
    const calls: Call[] = []
    const db = {
      prepare(sql: string) {
        const stmt = {
          _args: [] as unknown[],
          bind(...args: unknown[]) { this._args = args; return this },
          async all<T>() {
            calls.push({ sql, args: this._args })
            if (sql.includes('FROM resources')) return { results: [{ id: 1, url: 'https://x/1.pdf' }] as unknown as T[] }
            if (sql.includes('FROM works')) return { results: [{ id: 2, description: 'd', cover: 'https://x/2.png' }] as unknown as T[] }
            if (sql.includes('FROM diaries')) return { results: [{ id: 3, content: 'c' }] as unknown as T[] }
            if (sql.includes('FROM posts')) return { results: [{ id: 4, content: 'p' }] as unknown as T[] }
            return { results: [{ id: 5, content: 'm' }] as unknown as T[] }
          },
          async run() { return { meta: { changes: 0 } } },
          async first() { return null },
        }
        return stmt
      },
    } as unknown as D1DatabaseLike
    const targets = await collectUserContentForCleanup(db, 7)
    expect(targets.map((t) => [t.kind, t.id])).toEqual([
      ['diary', 3], ['resource', 1], ['work', 2], ['post', 4], ['comment', 5],
    ])
    expect(targets.find((t) => t.kind === 'work')!.extraUrls).toEqual(['https://x/2.png'])
    expect(targets.find((t) => t.kind === 'resource')!.extraUrls).toEqual(['https://x/1.pdf'])
    for (const call of calls) {
      expect(call.args).toEqual([7])
      expect(call.sql).toContain('= ?')
    }
  })

  it('deleteUserAccount 逐条调用 cleanup、失败不阻断，随后 UPDATE status=deleted 与 DELETE sessions', async () => {
    const calls: Call[] = []
    const db = {
      prepare(sql: string) {
        const stmt = {
          _args: [] as unknown[],
          bind(...args: unknown[]) { this._args = args; return this },
          async all<T>() {
            calls.push({ sql, args: this._args })
            if (sql.includes('FROM resources')) return { results: [{ id: 1, url: 'u' }] as unknown as T[] }
            return { results: [] as unknown as T[] }
          },
          async run() {
            calls.push({ sql, args: this._args })
            return { meta: { changes: sql.startsWith('DELETE FROM sessions') ? 3 : 1 } }
          },
          async first() { return null },
        }
        return stmt
      },
    } as unknown as D1DatabaseLike
    const cleaned: number[] = []
    const result = await deleteUserAccount(db, 9, {
      cleanup: async (target) => {
        cleaned.push(target.id)
        throw new Error('storage down')
      },
      now: () => '2026-12-26T00:00:00.000Z',
    })
    expect(result).toEqual({ ok: true, cleaned: 1, sessionsRevoked: 3 })
    expect(cleaned).toEqual([1])
    const update = calls.find((c) => c.sql.startsWith('UPDATE users'))!
    expect(update.sql).toContain("status = 'deleted'")
    expect(update.args).toEqual(['2026-12-26T00:00:00.000Z', 9])
    const sessions = calls.find((c) => c.sql === 'DELETE FROM sessions WHERE user_id = ?')!
    expect(sessions.args).toEqual([9])
    // 顺序：清理 → status → 会话
    const idxCleanup = calls.findIndex((c) => c.sql.startsWith('UPDATE users'))
    const idxSessions = calls.findIndex((c) => c.sql.startsWith('DELETE FROM sessions'))
    expect(idxCleanup).toBeGreaterThanOrEqual(0)
    expect(idxSessions).toBeGreaterThan(idxCleanup)
  })
})

describe('阶段 10 源码接线：export/delete 接口与设置页入口', () => {
  it('export 接口 requireUser + Content-Disposition attachment，不含敏感列', () => {
    const source = fs.readFileSync(path.join(root, 'server/api/me/export.get.ts'), 'utf8')
    expect(source).toContain('requireUser')
    expect(source).toContain('Content-Disposition')
    expect(source).toContain('attachment')
    const code = source.split('\n').filter((line) => !line.trim().startsWith('//')).join('\n')
    expect(code).not.toMatch(FORBIDDEN_PATTERN)
  })

  it('delete 接口调用 cleanupContentAttachments 与 clearSessionCookie，并登记写路由与限流', () => {
    const source = fs.readFileSync(path.join(root, 'server/api/me/delete.post.ts'), 'utf8')
    expect(source).toContain('cleanupContentAttachments')
    expect(source).toContain('clearSessionCookie')
    const registry = fs.readFileSync(path.join(root, 'server/utils/write-route-registry.ts'), 'utf8')
    expect(registry).toContain("{ method: 'POST', path: '/api/me/delete' }")
    const rules = fs.readFileSync(path.join(root, 'server/utils/rate-limit-rules.ts'), 'utf8')
    expect(rules).toContain("id: 'me:delete'")
  })

  it('设置页有导出按钮、注销二次确认与 localStorage 说明', () => {
    const source = fs.readFileSync(path.join(root, 'pages/settings/index.vue'), 'utf8')
    expect(source).toContain('/api/me/export')
    expect(source).toContain('/api/me/delete')
    expect(source).toContain('导出我的数据')
    expect(source).toContain('注销账号')
    expect(source).toContain('localStorage')
    expect(source).toContain('role="alertdialog"')
  })
})
