import type { D1DatabaseLike } from '~/types/content'
import { TOOL_KEYS, type ToolKey } from '~/composables/useToolStore'

// F4（D-055）：工具云同步、举报单、我的收藏、勋章自动发放与管理看板只读聚合

export interface UserToolItem {
  tool_key: ToolKey
  payload: unknown
  updated_at: string
}

export async function getUserTools(db: D1DatabaseLike, userId: number): Promise<UserToolItem[]> {
  const { results } = await db
    .prepare('SELECT tool_key, payload, updated_at FROM user_tools WHERE user_id = ? ORDER BY tool_key ASC')
    .bind(userId)
    .all<{ tool_key: ToolKey; payload: string; updated_at: string }>()
  const out: UserToolItem[] = []
  for (const row of results) {
    if (!(TOOL_KEYS as readonly string[]).includes(row.tool_key)) continue
    try { out.push({ tool_key: row.tool_key, payload: JSON.parse(row.payload), updated_at: row.updated_at }) } catch { /* 坏数据跳过 */ }
  }
  return out
}

export async function saveUserTools(
  db: D1DatabaseLike,
  userId: number,
  tools: Record<string, unknown>,
): Promise<UserToolItem[]> {
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
  const keys = Object.keys(tools).filter((k) => (TOOL_KEYS as readonly string[]).includes(k))
  for (const key of keys) {
    await db
      .prepare(`INSERT INTO user_tools (user_id, tool_key, payload, updated_at) VALUES (?, ?, ?, ?)
               ON CONFLICT (user_id, tool_key) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`)
      .bind(userId, key, JSON.stringify(tools[key]), now)
      .run()
  }
  return getUserTools(db, userId)
}

export type ReportTargetType = 'post' | 'comment'
export type ReportStatus = 'pending' | 'resolved' | 'dismissed'

export interface ReportItem {
  id: number
  target_type: ReportTargetType
  target_id: number
  reporter_id: number
  reporter_nickname: string
  reason: string
  status: ReportStatus
  handled_by: number | null
  handled_at: string | null
  created_at: string
}

export interface ReportListResult {
  items: ReportItem[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

export async function createReport(
  db: D1DatabaseLike,
  targetType: ReportTargetType,
  targetId: number,
  reporterId: number,
  reason: string,
): Promise<{ id: number } | null> {
  const sql = targetType === 'post'
    ? "SELECT id FROM posts WHERE id = ? AND status = 'visible'"
    : "SELECT id FROM comments WHERE id = ? AND status = 'visible'"
  const target = await db.prepare(sql).bind(targetId).first<{ id: number }>()
  if (!target) return null
  const created = await db
    .prepare('INSERT INTO reports (target_type, target_id, reporter_id, reason) VALUES (?, ?, ?, ?) RETURNING id')
    .bind(targetType, targetId, reporterId, reason)
    .first<{ id: number }>()
  return created?.id ? { id: created.id } : null
}

export async function listReports(
  db: D1DatabaseLike,
  opts: { status?: ReportStatus; page: number; pageSize: number },
): Promise<ReportListResult> {
  const where = opts.status ? 'WHERE r.status = ?' : ''
  const binds: unknown[] = opts.status ? [opts.status] : []
  const totalRow = await db.prepare('SELECT COUNT(*) AS total FROM reports r ' + where).bind(...binds).first<{ total: number }>()
  const total = Number(totalRow?.total ?? 0)
  const { results } = await db
    .prepare(`SELECT r.id, r.target_type, r.target_id, r.reporter_id, r.reason, r.status,
                     r.handled_by, r.handled_at, r.created_at, u.nickname AS reporter_nickname
              FROM reports r LEFT JOIN users u ON u.id = r.reporter_id
              ${where} ORDER BY r.created_at DESC, r.id DESC LIMIT ? OFFSET ?`)
    .bind(...binds, opts.pageSize, (opts.page - 1) * opts.pageSize)
    .all<Omit<ReportItem, 'reporter_nickname'> & { reporter_nickname: string | null }>()
  const items = results.map((r) => ({ ...r, reporter_nickname: r.reporter_nickname ?? '' }))
  return { items, total, page: opts.page, pageSize: opts.pageSize, hasMore: opts.page * opts.pageSize < total }
}

export async function setReportStatus(
  db: D1DatabaseLike,
  reportId: number,
  status: 'resolved' | 'dismissed',
  handlerId: number,
): Promise<boolean> {
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
  const result = await db
    .prepare('UPDATE reports SET status = ?, handled_by = ?, handled_at = ? WHERE id = ? AND status = ?')
    .bind(status, handlerId, now, reportId, 'pending')
    .run()
  return (result.meta?.changes ?? 0) > 0
}

export interface FavoriteItem {
  id: number
  title: string
  excerpt: string
  author_id: number
  author_nickname: string
  like_count: number
  comment_count: number
  created_at: string
  favorited_at: string
}

export async function listMyFavorites(
  db: D1DatabaseLike,
  userId: number,
  page: number,
  pageSize: number,
): Promise<{ items: FavoriteItem[]; total: number; page: number; pageSize: number; hasMore: boolean }> {
  const totalRow = await db
    .prepare("SELECT COUNT(*) AS total FROM post_favorites f JOIN posts p ON p.id = f.post_id WHERE f.user_id = ? AND p.status = 'visible'")
    .bind(userId)
    .first<{ total: number }>()
  const total = Number(totalRow?.total ?? 0)
  const { results } = await db
    .prepare(`SELECT p.id, p.title, p.content, p.author_id, p.like_count, p.comment_count, p.created_at, f.created_at AS favorited_at, u.nickname AS author_nickname
              FROM post_favorites f JOIN posts p ON p.id = f.post_id
              LEFT JOIN users u ON u.id = p.author_id
              WHERE f.user_id = ? AND p.status = 'visible'
              ORDER BY f.created_at DESC, f.id DESC LIMIT ? OFFSET ?`)
    .bind(userId, pageSize, (page - 1) * pageSize)
    .all<Omit<FavoriteItem, 'excerpt'> & { content: string }>()
  const items = results.map((r) => ({
    id: r.id, title: r.title, excerpt: r.content.slice(0, 140), author_id: r.author_id,
    author_nickname: r.author_nickname ?? '', like_count: r.like_count,
    comment_count: r.comment_count, created_at: r.created_at, favorited_at: r.favorited_at,
  }))
  return { items, total, page, pageSize, hasMore: page * pageSize < total }
}

// 勋章自动发放：仅 post_count / like_received 两类条件，按 badges 表阈值判定，INSERT OR IGNORE 幂等
export async function awardBadgesForUser(
  db: D1DatabaseLike,
  userId: number,
  metric: 'post_count' | 'like_received',
): Promise<void> {
  const badges = await db
    .prepare('SELECT id, condition_value FROM badges WHERE condition_type = ? AND condition_value > 0')
    .bind(metric)
    .all<{ id: number; condition_value: number }>()
  if (!badges.results.length) return
  const { sql, binds } = metric === 'post_count'
    ? { sql: "(SELECT COUNT(*) FROM posts WHERE author_id = ? AND status = 'visible')", binds: [userId] }
    : { sql: "(SELECT COALESCE(SUM(like_count), 0) FROM posts WHERE author_id = ? AND status = 'visible')", binds: [userId] }
  const valueRow = await db.prepare('SELECT ' + sql + ' AS v').bind(...binds).first<{ v: number }>()
  const value = Number(valueRow?.v ?? 0)
  for (const badge of badges.results) {
    if (value >= badge.condition_value) {
      await db
        .prepare('INSERT OR IGNORE INTO user_badges (user_id, badge_id, awarded_by) VALUES (?, ?, NULL)')
        .bind(userId, badge.id)
        .run()
    }
  }
}

export interface AdminDashboardData {
  userCount: number
  posts7d: number
  comments7d: number
  activeToday: number
  attachmentCount: number
  attachmentBytes: number
  rateLimitHits: number
}

export async function getAdminDashboard(db: D1DatabaseLike): Promise<AdminDashboardData> {
  const now = new Date()
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ')
  const today = now.toISOString().slice(0, 10) + '%'
  const row = await db
    .prepare(`SELECT
        (SELECT COUNT(*) FROM users WHERE status = 'active') AS user_count,
        (SELECT COUNT(*) FROM posts WHERE created_at >= ?) AS posts_7d,
        (SELECT COUNT(*) FROM comments WHERE created_at >= ?) AS comments_7d,
        (SELECT COUNT(*) FROM users WHERE last_login_at LIKE ?) AS active_today,
        (SELECT COUNT(*) FROM attachments) AS attachment_count,
        (SELECT COALESCE(SUM(size_bytes), 0) FROM attachments) AS attachment_bytes,
        (SELECT COUNT(*) FROM rate_limits) AS rate_limit_hits`)
    .bind(weekAgo, weekAgo, today)
    .first<Record<string, number>>()
  return {
    userCount: Number(row?.user_count ?? 0),
    posts7d: Number(row?.posts_7d ?? 0),
    comments7d: Number(row?.comments_7d ?? 0),
    activeToday: Number(row?.active_today ?? 0),
    attachmentCount: Number(row?.attachment_count ?? 0),
    attachmentBytes: Number(row?.attachment_bytes ?? 0),
    rateLimitHits: Number(row?.rate_limit_hits ?? 0),
  }
}
