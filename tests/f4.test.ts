import { describe, expect, it } from 'vitest'
import {
  awardBadgesForUser,
  createReport,
  getAdminDashboard,
  getUserTools,
  listMyFavorites,
  listReports,
  saveUserTools,
  setReportStatus,
} from '../queries/f4'

// 最小 in-memory D1 模拟：覆盖 F4 两张新表与聚合所需既有表
function createFakeDb() {
  const log: Array<{ sql: string; args: unknown[] }> = []
  const userTools = new Map<string, { tool_key: string; payload: string; updated_at: string }>()
  const reports: Array<Record<string, unknown>> = []
  const badges = [
    { id: 1, condition_type: 'post_count', condition_value: 1 },
    { id: 2, condition_type: 'like_received', condition_value: 10 },
    { id: 3, condition_type: 'checkin_streak', condition_value: 7 },
  ]
  const userBadges = new Set<string>()
  const posts = [
    { id: 10, author_id: 2, title: '帖子 A', content: '内容 A'.repeat(50), like_count: 12, comment_count: 1, status: 'visible', created_at: '2026-12-30 10:00:00' },
    { id: 11, author_id: 2, title: '帖子 B', content: '内容 B', like_count: 3, comment_count: 0, status: 'visible', created_at: '2026-12-31 10:00:00' },
  ]
  const comments = [{ id: 20, status: 'visible' }]
  const favorites = [{ id: 1, post_id: 10, user_id: 1, created_at: '2026-12-31 12:00:00' }]
  const users = [{ id: 1, status: 'active', last_login_at: '2026-12-31 08:00:00', nickname: '我' }, { id: 2, status: 'active', last_login_at: '2026-01-01 08:00:00', nickname: '作者' }]
  const attachments = [{ size_bytes: 100 }, { size_bytes: 250 }]
  const rateLimits = [{ key: 'a' }]

  const db = {
    prepare(sql: string) {
      return {
        bind(...args: unknown[]) {
          return {
            async all() {
              log.push({ sql, args })
              if (sql.startsWith('SELECT tool_key, payload, updated_at FROM user_tools')) {
                return { results: [...userTools.values()].filter((r) => r.tool_key).map((r) => ({ ...r })) }
              }
              if (sql.startsWith('SELECT COUNT(*) AS total FROM reports')) return { results: [{ total: reports.length }] }
              if (sql.startsWith('SELECT r.id')) return { results: reports.map((r) => ({ ...r })) }
              if (sql.startsWith('SELECT COUNT(*) AS total FROM post_favorites')) return { results: [{ total: favorites.length }] }
              if (sql.startsWith('SELECT p.id, p.title')) return { results: favorites.map((f) => ({ id: f.post_id, title: posts.find((p) => p.id === f.post_id)!.title, content: posts.find((p) => p.id === f.post_id)!.content, author_id: 2, author_nickname: '作者', like_count: 12, comment_count: 1, created_at: '2026-12-30 10:00:00', favorited_at: f.created_at })) }
              if (sql.startsWith('SELECT id, condition_value FROM badges')) return { results: badges.filter((b) => b.condition_type === args[0]) }
              return { results: [] }
            },
            async first() {
              log.push({ sql, args })
              if (sql.startsWith('SELECT id FROM posts')) return posts.find((p) => p.id === args[0]) ? { id: args[0] } : null
              if (sql.startsWith('SELECT id FROM comments')) return comments.find((c) => c.id === args[0]) ? { id: args[0] } : null
              if (sql.includes('RETURNING id') && sql.includes('INSERT INTO reports')) {
                const row = { id: reports.length + 1, target_type: args[0], target_id: args[1], reporter_id: args[2], reason: args[3], status: 'pending', handled_by: null, handled_at: null, created_at: '2026-12-31 12:00:00', reporter_nickname: '我' }
                reports.push(row)
                return { id: row.id }
              }
              if (sql.includes('SELECT') && sql.includes('AS v')) {
                const uid = args[0]
                return { v: sql.includes('SUM(like_count)') ? posts.filter((p) => p.author_id === uid).reduce((s, p) => s + p.like_count, 0) : posts.filter((p) => p.author_id === uid).length }
              }
              if (sql.includes('SELECT COUNT(*) AS total')) return { total: 1 }
              if (sql.includes('SELECT') && sql.includes('AS user_count')) return { user_count: users.length, posts_7d: 2, comments_7d: 1, active_today: 1, attachment_count: attachments.length, attachment_bytes: 350, rate_limit_hits: rateLimits.length }
              return null
            },
            async run() {
              log.push({ sql, args })
              if (sql.includes('INSERT INTO user_tools')) {
                const [uid, key, payload, updated] = args as [number, string, string, string]
                userTools.set(uid + ':' + key, { tool_key: key, payload, updated_at: updated })
              }
              if (sql.includes('INSERT OR IGNORE INTO user_badges')) userBadges.add(args[0] + ':' + args[1])
              if (sql.includes('UPDATE reports SET status')) {
                const row = reports.find((r) => r.id === args[3] && r.status === 'pending')
                if (row) { row.status = args[0]; row.handled_by = args[1]; row.handled_at = args[2]; return { meta: { changes: 1 } } }
                return { meta: { changes: 0 } }
              }
              return { meta: { changes: 1 } }
            },
          }
        },
      }
    },
  }
  return { db: db as never, log, userTools, reports, userBadges }
}

describe('F4 工具云同步 / 举报 / 收藏 / 勋章 / 看板', () => {
  it('工具云同步按工具键 UPSERT 并解析 JSON 载荷', async () => {
    const { db } = createFakeDb()
    expect(await getUserTools(db, 1)).toEqual([])
    const saved = await saveUserTools(db, 1, { todo: [{ id: 'a', text: '学习', done: false }], unknown: 1 })
    expect(saved).toHaveLength(1)
    expect(saved[0].payload).toEqual([{ id: 'a', text: '学习', done: false }])
    await saveUserTools(db, 1, { todo: [{ id: 'b', text: '复习', done: true }] })
    expect((await getUserTools(db, 1))[0].payload).toEqual([{ id: 'b', text: '复习', done: true }])
  })

  it('举报仅接受可见目标，列表分页与状态审核幂等', async () => {
    const { db, reports } = createFakeDb()
    expect(await createReport(db, 'post', 999, 1, '垃圾')).toBeNull()
    expect(await createReport(db, 'post', 10, 1, '垃圾内容')).toEqual({ id: 1 })
    expect(await setReportStatus(db, 1, 'resolved', 3)).toBe(true)
    expect(await setReportStatus(db, 1, 'dismissed', 3)).toBe(false)
    expect(reports[0].status).toBe('resolved')
    const list = await listReports(db, { page: 1, pageSize: 10 })
    expect(list.total).toBe(1)
    expect(list.items[0].reason).toBe('垃圾内容')
  })

  it('我的收藏列表分页并截取正文摘要', async () => {
    const { db } = createFakeDb()
    const res = await listMyFavorites(db, 1, 1, 10)
    expect(res.total).toBe(1)
    expect(res.items[0].title).toBe('帖子 A')
    expect(res.items[0].excerpt.length).toBe(140)
    expect(res.hasMore).toBe(false)
  })

  it('勋章自动发放只处理 post_count / like_received，INSERT OR IGNORE 幂等', async () => {
    const { db, userBadges, log } = createFakeDb()
    await awardBadgesForUser(db, 2, 'post_count')
    expect(userBadges.has('2:1')).toBe(true)
    await awardBadgesForUser(db, 2, 'like_received')
    expect(userBadges.has('2:2')).toBe(true)
    await awardBadgesForUser(db, 2, 'like_received')
    expect(userBadges.size).toBe(2)
    expect(log.some((l) => l.sql.includes('checkin_streak'))).toBe(false)
  })

  it('管理看板只读聚合 7 项指标', async () => {
    const { db } = createFakeDb()
    const data = await getAdminDashboard(db)
    expect(data).toEqual({
      userCount: 2, posts7d: 2, comments7d: 1, activeToday: 1,
      attachmentCount: 2, attachmentBytes: 350, rateLimitHits: 1,
    })
  })
})
