import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  ADMIN_CONTENT_TYPES,
  deleteAdminContent,
  listAdminContentPage,
  normalizeAdminContentPage,
} from '../queries/admin'
import type { AdminContentDeleteTarget } from '../queries/admin'
import type { D1DatabaseLike } from '../types/content'

interface Call { sql: string; args: unknown[] }

function createFakeDb(options: {
  total?: number
  row?: Record<string, unknown> | null
  changes?: number
} = {}) {
  const calls: Call[] = []
  const db = {
    prepare(sql: string) {
      const stmt = {
        _args: [] as unknown[],
        bind(...args: unknown[]) { this._args = args; return this },
        async first<T>() {
          calls.push({ sql, args: this._args })
          if (sql.includes('COUNT(*) AS total')) return { total: options.total ?? 0 } as unknown as T
          if (sql.startsWith('SELECT') && options.row !== undefined) return (options.row ?? null) as unknown as T
          return null as unknown as T
        },
        async all<T>() {
          calls.push({ sql, args: this._args })
          return { results: [] as unknown as T[] }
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

describe('阶段 9 后台内容管理：分页参数归一化', () => {
  it('page/pageSize 夹取边界，q 截断 60 字', () => {
    expect(normalizeAdminContentPage({})).toEqual({ q: '', page: 1, pageSize: 10 })
    expect(normalizeAdminContentPage({ page: 0, pageSize: 0 })).toEqual({ q: '', page: 1, pageSize: 10 })
    expect(normalizeAdminContentPage({ page: -5, pageSize: 500 })).toEqual({ q: '', page: 1, pageSize: 50 })
    expect(normalizeAdminContentPage({ page: 2.9, pageSize: 20 })).toEqual({ q: '', page: 2, pageSize: 20 })
    expect(normalizeAdminContentPage({ q: '  ' + '字'.repeat(80) + '  ' }).q).toHaveLength(60)
  })

  it('ADMIN_CONTENT_TYPES 含五类内容', () => {
    expect([...ADMIN_CONTENT_TYPES]).toEqual(['posts', 'comments', 'diaries', 'resources', 'works'])
  })
})

describe('阶段 9 listAdminContentPage：参数化 + 分页', () => {
  const types = ['posts', 'comments', 'diaries', 'resources', 'works'] as const

  for (const type of types) {
    it(type + ' 带 q 时 LIKE 通配符被转义且绑定参数、LIMIT/OFFSET 正确', async () => {
      const { db, calls } = createFakeDb({ total: 35 })
      const page = await listAdminContentPage(db, type, { q: '50%_off', page: 3, pageSize: 10 })
      expect(page.total).toBe(35)
      expect(page.page).toBe(3)
      expect(page.pageSize).toBe(10)
      expect(page.hasMore).toBe(true)
      const listCall = calls.find((c) => c.sql.includes('LIMIT ? OFFSET ?'))
      expect(listCall).toBeDefined()
      const binds = listCall!.args
      expect(binds[binds.length - 2]).toBe(10)
      expect(binds[binds.length - 1]).toBe(20)
      const pattern = binds.find((b) => typeof b === 'string' && b.startsWith('%'))
      expect(pattern).toBe('%50\\%\\_off%')
      expect(listCall!.sql).toContain("ESCAPE '\\'")
      expect(listCall!.sql).not.toContain('50%_off')
    })
  }

  it('无 q 时不拼搜索条件；最后一页 hasMore=false', async () => {
    const { db, calls } = createFakeDb({ total: 20 })
    const page = await listAdminContentPage(db, 'posts', { page: 2, pageSize: 10 })
    expect(page.hasMore).toBe(false)
    const listCall = calls.find((c) => c.sql.includes('LIMIT ? OFFSET ?'))
    expect(listCall!.sql).not.toContain('LIKE')
    expect(listCall!.args).toEqual([10, 10])
  })

  it('未知类型返回空结果', async () => {
    const { db } = createFakeDb({ total: 5 })
    const page = await listAdminContentPage(db, 'unknown' as never, { page: 1, pageSize: 10 })
    expect(page).toEqual({ items: [], total: 0, page: 1, pageSize: 10, hasMore: false })
  })
})

describe('阶段 9 deleteAdminContent：三类新内容走 beforeDelete + 物理删除', () => {
  it('diaries 传正文与作者，再物理删除', async () => {
    const { db, calls } = createFakeDb({ row: { id: 7, user_id: 2, content: '日记正文' } })
    const targets: AdminContentDeleteTarget[] = []
    const result = await deleteAdminContent(db, 'diaries', 7, { beforeDelete: async (t) => { targets.push(t) } })
    expect(result).toBe('ok')
    expect(targets).toEqual([{ type: 'diaries', id: 7, ownerId: 2, content: '日记正文' }])
    expect(calls.some((c) => c.sql === 'DELETE FROM diaries WHERE id = ?' && c.args[0] === 7)).toBe(true)
  })

  it('resources 传链接作为 extraUrls', async () => {
    const { db, calls } = createFakeDb({ row: { id: 3, user_id: 4, url: 'https://cdn.example/r.pdf' } })
    const targets: AdminContentDeleteTarget[] = []
    const result = await deleteAdminContent(db, 'resources', 3, { beforeDelete: async (t) => { targets.push(t) } })
    expect(result).toBe('ok')
    expect(targets[0]).toMatchObject({ type: 'resources', ownerId: 4, content: '', extraUrls: ['https://cdn.example/r.pdf'] })
    expect(calls.some((c) => c.sql === 'DELETE FROM resources WHERE id = ?')).toBe(true)
  })

  it('works 传描述与封面作为 extraUrls', async () => {
    const { db, calls } = createFakeDb({ row: { id: 9, user_id: 2, description: '作品描述', cover: 'https://cdn.example/c.png' } })
    const targets: AdminContentDeleteTarget[] = []
    const result = await deleteAdminContent(db, 'works', 9, { beforeDelete: async (t) => { targets.push(t) } })
    expect(result).toBe('ok')
    expect(targets[0]).toMatchObject({ type: 'works', ownerId: 2, content: '作品描述', extraUrls: ['https://cdn.example/c.png'] })
    expect(calls.some((c) => c.sql === 'DELETE FROM works WHERE id = ?')).toBe(true)
  })

  it('记录不存在返回 not_found，不调用 beforeDelete', async () => {
    const { db } = createFakeDb({ row: null })
    const targets: AdminContentDeleteTarget[] = []
    const result = await deleteAdminContent(db, 'works', 999, { beforeDelete: async (t) => { targets.push(t) } })
    expect(result).toBe('not_found')
    expect(targets).toEqual([])
  })
})

describe('阶段 9 契约：API 透传 q/page/pageSize，页面包含 5 tab', () => {
  const root = resolve(__dirname, '..')
  it('GET /api/admin/content 读取 q/page/pageSize 并返回分页结构', () => {
    const src = readFileSync(resolve(root, 'server/api/admin/content/index.get.ts'), 'utf8')
    expect(src).toContain("queryString(event, 'q')")
    expect(src).toContain("queryInt(event, 'page'")
    expect(src).toContain("queryInt(event, 'pageSize'")
    expect(src).toContain('listAdminContentPage(')
    expect(src).toContain('requireAdminOrOwner(event)')
  })

  it('删除接口 beforeDelete 透传 extraUrls 给附件清理', () => {
    const src = readFileSync(resolve(root, 'server/api/admin/content/[id]/delete.post.ts'), 'utf8')
    expect(src).toContain('cleanupContentAttachments(')
    expect(src).toContain('extraUrls')
  })

  it('constants/admin.ts 的 tab 与查询层一致', () => {
    const src = readFileSync(resolve(root, 'constants/admin.ts'), 'utf8')
    for (const type of ['posts', 'comments', 'diaries', 'resources', 'works']) {
      expect(src).toContain(type)
    }
    const page = readFileSync(resolve(root, 'pages/admin/content/index.vue'), 'utf8')
    expect(page).toContain('ADMIN_CONTENT_TAB_KEYS')
    expect(page).toContain("role=\"search\"")
    expect(page).toContain('aria-label=\"分页\"')
  })
})
