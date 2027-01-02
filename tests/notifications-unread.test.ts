import { describe, expect, it } from 'vitest'
import {
  countUnreadNotifications,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../queries/notifications'
import { formatUnreadBadge, normalizeUnreadCount, unreadAriaLabel } from '../utils/notifications'

interface NotificationRow {
  id: number
  user_id: number
  actor_id: number | null
  type: string
  title: string
  content: string
  link: string
  is_read: number
  created_at: string
}

// 最小 in-memory D1 模拟：只认 notifications 表（含 users LEFT JOIN 结果字段），记录 SQL 与绑定参数
function createFakeDb(initial: NotificationRow[] = []) {
  const rows: NotificationRow[] = initial.map((r) => ({ ...r }))
  const log: Array<{ sql: string; args: unknown[] }> = []

  function run(sql: string, args: unknown[]) {
    log.push({ sql, args })
    // F2：未读数 COUNT（is_read = 0）仍按 userId 统计
    if (sql.includes('COUNT(*) AS c') && sql.includes('is_read = 0')) {
      const [userId] = args as [number]
      const c = rows.filter((r) => r.user_id === userId && r.is_read === 0).length
      return { results: [{ c }] }
    }
    // F2：分页 total COUNT（同筛选条件全部条数，非未读）
    if (sql.startsWith('SELECT COUNT(*) AS total')) {
      const userId = args[0] as number
      const types = args.slice(1) as string[]
      let list = rows.filter((r) => r.user_id === userId)
      if (types.length) list = list.filter((r) => types.includes(r.type))
      return { results: [{ total: list.length }] }
    }
    if (sql.startsWith('SELECT')) {
      const hasOffset = sql.includes('OFFSET ?')
      const userId = args[0] as number
      const types = hasOffset ? (args.slice(1, -2) as string[]) : (args.slice(1, -1) as string[])
      const limit = hasOffset ? (args[args.length - 2] as number) : (args[args.length - 1] as number)
      const offset = hasOffset ? (args[args.length - 1] as number) : 0
      let list = rows.filter((r) => r.user_id === userId)
      if (types.length) list = list.filter((r) => types.includes(r.type))
      list = [...list].sort((a, b) => (a.created_at < b.created_at ? 1 : -1) || b.id - a.id).slice(offset, offset + limit)
      return {
        results: list.map((r) => ({ ...r, actor_nickname: null, actor_avatar: null })),
      }
    }
    if (sql.startsWith('UPDATE') && sql.includes('is_read = 1 WHERE id = ?')) {
      const [id, userId] = args as [number, number]
      const row = rows.find((r) => r.id === id && r.user_id === userId)
      if (!row) return { results: [], meta: { changes: 0 } }
      row.is_read = 1
      return { results: [], meta: { changes: 1 } }
    }
    if (sql.startsWith('UPDATE') && sql.includes('is_read = 1 WHERE user_id = ?')) {
      const [userId] = args as [number]
      let changes = 0
      for (const row of rows) {
        if (row.user_id === userId && row.is_read === 0) {
          row.is_read = 1
          changes += 1
        }
      }
      return { results: [], meta: { changes } }
    }
    throw new Error('unexpected sql: ' + sql)
  }

  const db = {
    prepare(sql: string) {
      let args: unknown[] = []
      const stmt = {
        bind(...values: unknown[]) {
          args = values
          return stmt
        },
        async first<T>() {
          return (run(sql, args).results[0] ?? null) as T | null
        },
        async all<T>() {
          return { results: run(sql, args).results as T[] }
        },
        async run() {
          return run(sql, args)
        },
      }
      return stmt
    },
  }

  return { db: db as unknown as import('~/types/content').D1DatabaseLike, log, rows }
}

function makeRows(): NotificationRow[] {
  return [
    { id: 1, user_id: 2, actor_id: 1, type: 'comment', title: 'A 回复了你', content: '', link: '/community/1', is_read: 0, created_at: '2026-12-26 10:00:00' },
    { id: 2, user_id: 2, actor_id: null, type: 'system', title: '系统消息', content: '', link: '', is_read: 0, created_at: '2026-12-26 11:00:00' },
    { id: 3, user_id: 2, actor_id: null, type: 'like', title: '已读消息', content: '', link: '', is_read: 1, created_at: '2026-12-26 09:00:00' },
    { id: 4, user_id: 9, actor_id: null, type: 'system', title: '别人的未读', content: '', link: '', is_read: 0, created_at: '2026-12-26 12:00:00' },
  ]
}

describe('formatUnreadBadge / normalizeUnreadCount / unreadAriaLabel', () => {
  it('0 不显示徽章，1–99 显示原数，>99 显示 99+', () => {
    expect(formatUnreadBadge(0)).toBe('')
    expect(formatUnreadBadge(1)).toBe('1')
    expect(formatUnreadBadge(42)).toBe('42')
    expect(formatUnreadBadge(99)).toBe('99')
    expect(formatUnreadBadge(100)).toBe('99+')
    expect(formatUnreadBadge(12345)).toBe('99+')
  })

  it('非法输入归一为 0，负数与小数被钳制', () => {
    expect(normalizeUnreadCount(undefined)).toBe(0)
    expect(normalizeUnreadCount(null)).toBe(0)
    expect(normalizeUnreadCount('abc')).toBe(0)
    expect(normalizeUnreadCount(Number.NaN)).toBe(0)
    expect(normalizeUnreadCount(-5)).toBe(0)
    expect(normalizeUnreadCount(3.9)).toBe(3)
    expect(formatUnreadBadge(-1)).toBe('')
  })

  it('aria-label 带未读数，0 条时为无未读文案', () => {
    expect(unreadAriaLabel(0)).toBe('通知，没有未读通知')
    expect(unreadAriaLabel(3)).toBe('通知，未读 3 条')
    expect(unreadAriaLabel(150)).toBe('通知，未读 150 条')
  })

  it('轮询间隔为 5s', async () => {
    const { NOTIFICATION_UNREAD_POLL_INTERVAL_MS } = await import('../constants/social')
    expect(NOTIFICATION_UNREAD_POLL_INTERVAL_MS).toBe(5000)
  })
})

describe('countUnreadNotifications / 已读回执后的 unreadCount', () => {
  it('只统计本人未读，SQL 为参数化 COUNT 且条件正确', async () => {
    const { db, log } = createFakeDb(makeRows())
    expect(await countUnreadNotifications(db, 2)).toBe(2)
    expect(log).toHaveLength(1)
    expect(log[0].sql).toBe('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = 0')
    expect(log[0].args).toEqual([2])
  })

  it('列表返回的 unreadCount 与独立统计一致', async () => {
    const { db } = createFakeDb(makeRows())
    const res = await listNotifications(db, 2, { limit: 10 })
    expect(res.items).toHaveLength(3)
    expect(res.unreadCount).toBe(2)
  })

  it('单条已读只影响本人，未读数随之减少', async () => {
    const { db, rows } = createFakeDb(makeRows())
    expect(await markNotificationRead(db, 1, 2)).toBe(true)
    expect(rows.find((r) => r.id === 1)?.is_read).toBe(1)
    expect(await countUnreadNotifications(db, 2)).toBe(1)
    // 越权改他人通知不生效
    expect(await markNotificationRead(db, 4, 2)).toBe(false)
    expect(rows.find((r) => r.id === 4)?.is_read).toBe(0)
  })

  it('F2：分页返回 total/hasMore，offset 生效且未读数仍为全量', async () => {
    const { db } = createFakeDb(makeRows())
    const first = await listNotifications(db, 2, { limit: 2, offset: 0 })
    expect(first.items.map((n) => n.id)).toEqual([2, 1])
    expect(first.total).toBe(3)
    expect(first.hasMore).toBe(true)
    expect(first.unreadCount).toBe(2)
    const second = await listNotifications(db, 2, { limit: 2, offset: 2 })
    expect(second.items.map((n) => n.id)).toEqual([3])
    expect(second.total).toBe(3)
    expect(second.hasMore).toBe(false)
    const filtered = await listNotifications(db, 2, { types: ['system'], limit: 20, offset: 0 })
    expect(filtered.total).toBe(1)
    expect(filtered.items.map((n) => n.id)).toEqual([2])
    expect(filtered.unreadCount).toBe(2)
  })

  it('全部已读返回变化条数，之后未读数为 0，且不影响他人', async () => {
    const { db, rows } = createFakeDb(makeRows())
    expect(await markAllNotificationsRead(db, 2)).toBe(2)
    expect(await countUnreadNotifications(db, 2)).toBe(0)
    expect(rows.find((r) => r.id === 4)?.is_read).toBe(0)
    expect(await markAllNotificationsRead(db, 2)).toBe(0)
  })
})
