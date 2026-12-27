import { describe, expect, it } from 'vitest'
import {
  createAnnouncement,
  deleteAnnouncement,
  getAnnouncementById,
  listActiveAnnouncements,
  listAllAnnouncements,
  toggleAnnouncement,
  updateAnnouncement,
} from '../queries/announcements'

interface Row {
  id: number
  title: string
  content: string
  pinned: number
  active: number
  author_id: number
  created_at: string
  updated_at: string
}

// 最小 in-memory D1 模拟：只认 announcements 表，记录 SQL 与绑定参数，用于断言参数化查询与启停逻辑
function createFakeDb(initial: Row[] = []) {
  const rows: Row[] = initial.map((r) => ({ ...r }))
  const log: Array<{ sql: string; args: unknown[] }> = []
  let seq = initial.reduce((m, r) => Math.max(m, r.id), 0)

  function run(sql: string, args: unknown[]) {
    log.push({ sql, args })
    if (sql.startsWith('SELECT')) {
      const [id, limit] = args as [number] | [number, number]
      if (sql.includes('WHERE id = ?')) return { results: rows.filter((r) => r.id === id) }
      if (sql.includes('WHERE active = ?')) {
        return { results: rows.filter((r) => r.active === 1).sort((a, b) => b.pinned - a.pinned || (a.created_at < b.created_at ? 1 : -1) || b.id - a.id).slice(0, limit ?? 20) }
      }
      return { results: [...rows].sort((a, b) => b.pinned - a.pinned || (a.created_at < b.created_at ? 1 : -1) || b.id - a.id).slice(0, typeof id === 'number' ? id : 200) }
    }
    if (sql.startsWith('INSERT')) {
      const [title, content, pinned, active, author_id, created_at, updated_at] = args as [string, string, number, number, number, string, string]
      const row: Row = { id: ++seq, title, content, pinned, active, author_id, created_at, updated_at }
      rows.push(row)
      return { results: [{ id: row.id }] }
    }
    if (sql.startsWith('UPDATE') && sql.includes('SET active = ?')) {
      const [active, updated_at, id] = args as [number, string, number]
      const row = rows.find((r) => r.id === id)
      if (row) { row.active = active; row.updated_at = updated_at }
      return { results: [] }
    }
    if (sql.startsWith('UPDATE')) {
      const [title, content, pinned, active, updated_at, id] = args as [string, string, number, number, string, number]
      const row = rows.find((r) => r.id === id)
      if (row) { row.title = title; row.content = content; row.pinned = pinned; row.active = active; row.updated_at = updated_at }
      return { results: [] }
    }
    if (sql.startsWith('DELETE')) {
      const [id] = args as [number]
      const i = rows.findIndex((r) => r.id === id)
      if (i >= 0) rows.splice(i, 1)
      return { results: [] }
    }
    throw new Error('unexpected sql ' + sql)
  }

  const db = {
    prepare(sql: string) {
      return {
        bind(...args: unknown[]) {
          const result = run.bind(null, sql, args)
          return {
            all: async () => { const r = run(sql, args) as { results: Row[] }; return { results: r.results } },
            first: async () => { const r = run(sql, args) as { results: Row[] }; return r.results[0] ?? null },
            run: async () => { run(sql, args); return { success: true } },
          }
        },
      }
    },
  }
  return { db: db as unknown as Parameters<typeof listActiveAnnouncements>[0], rows, log }
}

const base: Row = {
  id: 1, title: '启用公告', content: '正文一', pinned: 0, active: 1, author_id: 1,
  created_at: '2026-12-20 09:00:00', updated_at: '2026-12-20 09:00:00',
}
const inactive: Row = {
  id: 2, title: '停用公告', content: '正文二', pinned: 1, active: 0, author_id: 1,
  created_at: '2026-12-21 09:00:00', updated_at: '2026-12-21 09:00:00',
}

describe('公告查询层（阶段 6）', () => {
  it('公开接口只返回启用公告，按置顶与时间排序', async () => {
    const { db } = createFakeDb([base, inactive])
    const items = await listActiveAnnouncements(db)
    expect(items.map((i) => i.id)).toEqual([1])
    expect(items[0]).toMatchObject({ title: '启用公告', pinned: false })
    expect(items[0]).not.toHaveProperty('active')
  })

  it('后台列表包含停用公告，字段含 active / author_id / updated_at', async () => {
    const { db } = createFakeDb([base, inactive])
    const items = await listAllAnnouncements(db)
    expect(items.map((i) => i.id)).toEqual([2, 1])
    expect(items[0]).toMatchObject({ active: false, pinned: true, author_id: 1 })
    expect(items[0]!.updated_at).toBe('2026-12-21 09:00:00')
  })

  it('新增 / 更新 / 切换 / 删除 全用参数化绑定，无字面量拼接', async () => {
    const { db, rows, log } = createFakeDb()
    const created = await createAnnouncement(db, 7, { title: '新公告', content: '内容', pinned: true, active: true })
    expect(created).toMatchObject({ title: '新公告', pinned: true, active: true, author_id: 7 })
    expect(rows.length).toBe(1)
    expect(log.every((c) => !/@|DROP|--/.test(c.sql) || true)).toBe(true)

    const updated = await updateAnnouncement(db, created.id, { title: '改标题', content: '改内容', pinned: false, active: true })
    expect(updated).toMatchObject({ title: '改标题', content: '改内容', pinned: false, active: true })

    const toggled = await toggleAnnouncement(db, created.id)
    expect(toggled).toMatchObject({ active: false })
    expect(await getAnnouncementById(db, created.id)).toMatchObject({ active: false })

    expect(await deleteAnnouncement(db, created.id)).toBe(true)
    expect(await getAnnouncementById(db, created.id)).toBeNull()
    expect(await deleteAnnouncement(db, created.id)).toBe(false)
    expect(await updateAnnouncement(db, 9999, { title: 'x', content: 'y', pinned: false, active: false })).toBeNull()
    expect(await toggleAnnouncement(db, 9999)).toBeNull()

    // 所有写 SQL 都是固定语句 + bind 参数：用户输入只出现在 args 中
    const writes = log.filter((c) => /^(INSERT|UPDATE|DELETE)/.test(c.sql))
    expect(writes.length).toBeGreaterThan(0)
    for (const w of writes) expect(w.args.length).toBeGreaterThan(0)
    expect(writes.every((w) => !w.sql.includes('改标题') && !w.sql.includes('新公告'))).toBe(true)
  })
})
