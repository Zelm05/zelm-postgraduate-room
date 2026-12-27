import type { D1DatabaseLike } from '~/types/content'

// v2 R9 管理后台查询与写入（D-033）：用户管理 / 内容管理 / 站点配置
// 权限差由 server/utils/auth.ts 守卫在 API 层强制执行；本模块只负责 SQL，不返回任何密码/令牌列

export const ADMIN_CONTENT_TYPES = ['posts', 'comments', 'diaries', 'resources', 'works'] as const
export type AdminContentType = (typeof ADMIN_CONTENT_TYPES)[number]

export interface AdminUserItem {
  id: number
  email: string
  nickname: string
  avatar_url: string
  role: 'owner' | 'admin' | 'user'
  status: 'active' | 'banned' | 'deleted'
  created_at: string
  last_login_at: string | null
  post_count: number
}

export interface AdminUserListResult {
  items: AdminUserItem[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

interface AdminUserRow {
  id: number
  email: string
  nickname: string
  avatar_url: string
  role: 'owner' | 'admin' | 'user'
  status: 'active' | 'banned' | 'deleted'
  created_at: string
  last_login_at: string | null
  post_count: number
}

function escapeLike(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_')
}

// 用户列表：排除已软删账号；q 匹配昵称或邮箱；带可见帖子数
export async function listAdminUsers(
  db: D1DatabaseLike,
  opts: { q: string; page: number; pageSize: number },
): Promise<AdminUserListResult> {
  const page = Math.max(1, Math.trunc(opts.page) || 1)
  const pageSize = Math.min(Math.max(Math.trunc(opts.pageSize) || 10, 1), 50)
  const q = opts.q.trim()
  const where: string[] = ["u.status <> 'deleted'"]
  const binds: unknown[] = []
  if (q) {
    where.push("(u.nickname LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\')")
    const pattern = '%' + escapeLike(q) + '%'
    binds.push(pattern, pattern)
  }
  const whereSql = where.join(' AND ')
  const totalRow = await db
    .prepare('SELECT COUNT(*) AS total FROM users u WHERE ' + whereSql)
    .bind(...binds)
    .first<{ total: number }>()
  const total = Number(totalRow?.total ?? 0)
  const { results } = await db
    .prepare(
      `SELECT u.id, u.email, u.nickname, u.avatar_url, u.role, u.status, u.created_at, u.last_login_at,
              (SELECT COUNT(*) FROM posts p WHERE p.author_id = u.id AND p.status = 'visible') AS post_count
       FROM users u WHERE ` + whereSql + ' ORDER BY u.id ASC LIMIT ? OFFSET ?',
    )
    .bind(...binds, pageSize, (page - 1) * pageSize)
    .all<AdminUserRow>()
  return {
    items: results.map((row) => ({ ...row, post_count: Number(row.post_count ?? 0) })),
    total,
    page,
    pageSize,
    hasMore: page * pageSize < total,
  }
}

export async function getAdminUserBrief(
  db: D1DatabaseLike,
  id: number,
): Promise<{ id: number; role: 'owner' | 'admin' | 'user'; status: 'active' | 'banned' | 'deleted' } | null> {
  const row = await db
    .prepare('SELECT id, role, status FROM users WHERE id = ?')
    .bind(id)
    .first<{ id: number; role: 'owner' | 'admin' | 'user'; status: 'active' | 'banned' | 'deleted' }>()
  return row ?? null
}

export type AdminUserActionResult = 'ok' | 'not_found' | 'owner'

// 改角色：只允许 user / admin（owner 不可通过此入口产生或变更）
export async function updateUserRole(db: D1DatabaseLike, targetId: number, role: 'user' | 'admin'): Promise<AdminUserActionResult> {
  const row = await db
    .prepare('SELECT id, role, status FROM users WHERE id = ?')
    .bind(targetId)
    .first<{ id: number; role: string; status: string }>()
  if (!row || row.status === 'deleted') return 'not_found'
  if (row.role === 'owner') return 'owner'
  await db.prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ?').bind(role, nowSql(), targetId).run()
  return 'ok'
}

// 启用 / 禁用：禁用时清除该用户全部会话，立即失效已有 cookie
export async function updateUserStatus(db: D1DatabaseLike, targetId: number, status: 'active' | 'banned'): Promise<AdminUserActionResult> {
  const row = await db
    .prepare('SELECT id, role, status FROM users WHERE id = ?')
    .bind(targetId)
    .first<{ id: number; role: string; status: string }>()
  if (!row || row.status === 'deleted') return 'not_found'
  if (row.role === 'owner') return 'owner'
  await db.prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ?').bind(status, nowSql(), targetId).run()
  if (status === 'banned') {
    await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(targetId).run()
  }
  return 'ok'
}

// 删除用户：软删 status='deleted'（不物理删行，保留帖子/评论/好友等外键引用），并清除会话
export async function deleteUserAccount(db: D1DatabaseLike, targetId: number): Promise<AdminUserActionResult> {
  const row = await db
    .prepare('SELECT id, role, status FROM users WHERE id = ?')
    .bind(targetId)
    .first<{ id: number; role: string; status: string }>()
  if (!row) return 'not_found'
  if (row.role === 'owner') return 'owner'
  await db.prepare("UPDATE users SET status = 'deleted', updated_at = ? WHERE id = ?").bind(nowSql(), targetId).run()
  await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(targetId).run()
  return 'ok'
}

// ── 内容管理 ────────────────────────────────────────────────────────────

export interface AdminContentItem {
  id: number
  type: AdminContentType
  title: string
  excerpt: string
  author: string
  status: string
  created_at: string
  meta: string
}

function clip(text: string, max: number): string {
  const chars = Array.from(text.trim())
  return chars.length > max ? chars.slice(0, max).join('') + '…' : chars.join('')
}

// 阶段 9：内容管理统一分页 + 跨表搜索；pageSize 上限 50（与 listAdminUsers 一致）
export interface AdminContentPageOptions {
  q?: string
  page?: number
  pageSize?: number
}

export interface AdminContentPage {
  items: AdminContentItem[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

const SUBJECT_LABELS: Record<string, string> = {
  politics: '政治',
  english: '英语',
  math: '数学',
  major: '专业课',
}

export function normalizeAdminContentPage(opts: AdminContentPageOptions = {}): { q: string; page: number; pageSize: number } {
  const page = Math.max(1, Math.trunc(Number(opts.page)) || 1)
  const pageSize = Math.min(Math.max(Math.trunc(Number(opts.pageSize)) || 10, 1), 50)
  const q = (opts.q ?? '').trim().slice(0, 60)
  return { q, page, pageSize }
}

// 列出可见 / 未删除内容；已删除（软删）的行不再出现
export async function listAdminContent(db: D1DatabaseLike, type: AdminContentType): Promise<AdminContentItem[]> {
  const page = await listAdminContentPage(db, type, { page: 1, pageSize: 50 })
  return page.items
}

// 内容管理分页列表：按类型取 COUNT + LIMIT/OFFSET；q 跨标题/正文等字段模糊搜索（参数化 + ESCAPE）
export async function listAdminContentPage(
  db: D1DatabaseLike,
  type: AdminContentType,
  opts: AdminContentPageOptions = {},
): Promise<AdminContentPage> {
  const { q, page, pageSize } = normalizeAdminContentPage(opts)
  const pattern = '%' + escapeLike(q) + '%'
  const offset = (page - 1) * pageSize
  const like = "LIKE ? ESCAPE '\\'"

  if (type === 'posts') {
    const search = q ? ` AND (p.title ${like} OR p.content ${like})` : ''
    const binds = q ? [pattern, pattern] : []
    const totalRow = await db.prepare(`SELECT COUNT(*) AS total FROM posts p WHERE p.status <> 'deleted'${search}`).bind(...binds).first<{ total: number }>()
    const total = Number(totalRow?.total ?? 0)
    const { results } = await db
      .prepare(
        `SELECT p.id, p.title, p.content, p.status, p.created_at, u.nickname AS author
         FROM posts p JOIN users u ON u.id = p.author_id
         WHERE p.status <> 'deleted'${search} ORDER BY p.created_at DESC, p.id DESC LIMIT ? OFFSET ?`,
      )
      .bind(...binds, pageSize, offset)
      .all<{ id: number; title: string; content: string; status: string; created_at: string; author: string }>()
    return {
      items: results.map((row) => ({
        id: row.id,
        type,
        title: row.title,
        excerpt: clip(row.content, 90),
        author: row.author,
        status: row.status,
        created_at: row.created_at,
        meta: row.status === 'visible' ? '可见' : '已隐藏',
      })),
      total, page, pageSize, hasMore: page * pageSize < total,
    }
  }

  if (type === 'comments') {
    const search = q ? ` AND c.content ${like}` : ''
    const binds = q ? [pattern] : []
    const totalRow = await db.prepare(`SELECT COUNT(*) AS total FROM comments c WHERE c.status <> 'deleted'${search}`).bind(...binds).first<{ total: number }>()
    const total = Number(totalRow?.total ?? 0)
    const { results } = await db
      .prepare(
        `SELECT c.id, c.content, c.status, c.created_at, c.target_type, c.target_id, u.nickname AS author
         FROM comments c JOIN users u ON u.id = c.author_id
         WHERE c.status <> 'deleted'${search} ORDER BY c.created_at DESC, c.id DESC LIMIT ? OFFSET ?`,
      )
      .bind(...binds, pageSize, offset)
      .all<{ id: number; content: string; status: string; created_at: string; target_type: string; target_id: number; author: string }>()
    return {
      items: results.map((row) => ({
        id: row.id,
        type,
        title: '帖子评论 · 帖子 #' + row.target_id,
        excerpt: clip(row.content, 90),
        author: row.author,
        status: row.status,
        created_at: row.created_at,
        meta: row.target_type === 'post' ? '帖子评论' : '其他回应',
      })),
      total, page, pageSize, hasMore: page * pageSize < total,
    }
  }

  if (type === 'diaries') {
    const where = q ? `WHERE (d.title ${like} OR d.content ${like})` : ''
    const binds = q ? [pattern, pattern] : []
    const totalRow = await db.prepare(`SELECT COUNT(*) AS total FROM diaries d ${where}`).bind(...binds).first<{ total: number }>()
    const total = Number(totalRow?.total ?? 0)
    const { results } = await db
      .prepare(
        `SELECT d.id, d.title, d.content, d.published, d.created_at, COALESCE(u.nickname, '未知用户') AS author
         FROM diaries d LEFT JOIN users u ON u.id = d.user_id
         ${where} ORDER BY d.created_at DESC, d.id DESC LIMIT ? OFFSET ?`,
      )
      .bind(...binds, pageSize, offset)
      .all<{ id: number; title: string; content: string; published: number; created_at: string; author: string }>()
    return {
      items: results.map((row) => ({
        id: row.id,
        type,
        title: row.title,
        excerpt: clip(row.content ?? '', 90),
        author: row.author,
        status: row.published === 1 ? 'visible' : 'hidden',
        created_at: row.created_at,
        meta: row.published === 1 ? '已发布' : '未发布',
      })),
      total, page, pageSize, hasMore: page * pageSize < total,
    }
  }

  if (type === 'resources') {
    const where = q ? `WHERE (r.title ${like} OR r.url ${like})` : ''
    const binds = q ? [pattern, pattern] : []
    const totalRow = await db.prepare(`SELECT COUNT(*) AS total FROM resources r ${where}`).bind(...binds).first<{ total: number }>()
    const total = Number(totalRow?.total ?? 0)
    const { results } = await db
      .prepare(
        `SELECT r.id, r.subject, r.title, r.url, r.published, r.created_at, COALESCE(u.nickname, '未知用户') AS author
         FROM resources r LEFT JOIN users u ON u.id = r.user_id
         ${where} ORDER BY r.created_at DESC, r.id DESC LIMIT ? OFFSET ?`,
      )
      .bind(...binds, pageSize, offset)
      .all<{ id: number; subject: string; title: string; url: string; published: number; created_at: string; author: string }>()
    return {
      items: results.map((row) => ({
        id: row.id,
        type,
        title: row.title,
        excerpt: clip(row.url ?? '', 90),
        author: row.author,
        status: row.published === 1 ? 'visible' : 'hidden',
        created_at: row.created_at,
        meta: (SUBJECT_LABELS[row.subject] ?? row.subject) + ' · ' + (row.published === 1 ? '已发布' : '未发布'),
      })),
      total, page, pageSize, hasMore: page * pageSize < total,
    }
  }

  if (type === 'works') {
    const where = q ? `WHERE (w.title ${like} OR w.description ${like})` : ''
    const binds = q ? [pattern, pattern] : []
    const totalRow = await db.prepare(`SELECT COUNT(*) AS total FROM works w ${where}`).bind(...binds).first<{ total: number }>()
    const total = Number(totalRow?.total ?? 0)
    const { results } = await db
      .prepare(
        `SELECT w.id, w.title, w.description, w.published, w.created_at, COALESCE(u.nickname, '未知用户') AS author
         FROM works w LEFT JOIN users u ON u.id = w.user_id
         ${where} ORDER BY w.created_at DESC, w.id DESC LIMIT ? OFFSET ?`,
      )
      .bind(...binds, pageSize, offset)
      .all<{ id: number; title: string; description: string; published: number; created_at: string; author: string }>()
    return {
      items: results.map((row) => ({
        id: row.id,
        type,
        title: row.title,
        excerpt: clip(row.description ?? '', 90),
        author: row.author,
        status: row.published === 1 ? 'visible' : 'hidden',
        created_at: row.created_at,
        meta: row.published === 1 ? '已发布' : '未发布',
      })),
      total, page, pageSize, hasMore: page * pageSize < total,
    }
  }

  return { items: [], total: 0, page, pageSize, hasMore: false }
}

/** 删除前可读到的归属信息（阶段 8：帖子/评论正文与作者，供附件级联清理使用） */
export interface AdminContentDeleteTarget {
  type: AdminContentType
  id: number
  ownerId: number
  content: string
  /** 阶段 9：资料链接 / 作品封面等不在正文标记里的额外附件 URL */
  extraUrls?: string[]
}

// 删除内容：帖子/评论软删（status='deleted'），删除评论后同步回写所属帖子的 comment_count
// 阶段 8：beforeDelete 在确认记录存在、执行软删之前调用（附件清理失败不影响删除）
export async function deleteAdminContent(
  db: D1DatabaseLike,
  type: AdminContentType,
  id: number,
  options: { beforeDelete?: (target: AdminContentDeleteTarget) => Promise<void> } = {},
): Promise<'ok' | 'not_found'> {
  const now = nowSql()
  if (type === 'posts') {
    const row = await db
      .prepare("SELECT id, author_id, content FROM posts WHERE id = ? AND status <> 'deleted'")
      .bind(id)
      .first<{ id: number; author_id: number; content: string }>()
    if (!row) return 'not_found'
    if (options.beforeDelete) await options.beforeDelete({ type: 'posts', id: row.id, ownerId: row.author_id, content: row.content })
    const result = await db
      .prepare("UPDATE posts SET status = 'deleted', updated_at = ? WHERE id = ? AND status <> 'deleted'")
      .bind(now, id)
      .run()
    return (result.meta?.changes ?? 0) > 0 ? 'ok' : 'not_found'
  }
  if (type === 'comments') {
    const row = await db
      .prepare("SELECT id, target_type, target_id, author_id, content FROM comments WHERE id = ? AND status <> 'deleted'")
      .bind(id)
      .first<{ id: number; target_type: string; target_id: number; author_id: number; content: string }>()
    if (!row) return 'not_found'
    if (options.beforeDelete) await options.beforeDelete({ type: 'comments', id: row.id, ownerId: row.author_id, content: row.content })
    await db.prepare("UPDATE comments SET status = 'deleted', updated_at = ? WHERE id = ?").bind(now, id).run()
    if (row.target_type === 'post') {
      const countRow = await db
        .prepare("SELECT COUNT(*) AS c FROM comments WHERE target_type = 'post' AND target_id = ? AND status = 'visible'")
        .bind(row.target_id)
        .first<{ c: number }>()
      await db.prepare('UPDATE posts SET comment_count = ?, updated_at = ? WHERE id = ?').bind(Number(countRow?.c ?? 0), now, row.target_id).run()
    }
    return 'ok'
  }
  // 阶段 9：日记 / 资料 / 作品为物理删除；先取行（作者 + 正文/链接/封面）给 beforeDelete 做附件级联清理
  if (type === 'diaries') {
    const row = await db
      .prepare('SELECT id, user_id, content FROM diaries WHERE id = ?')
      .bind(id)
      .first<{ id: number; user_id: number | null; content: string }>()
    if (!row) return 'not_found'
    if (options.beforeDelete) await options.beforeDelete({ type, id: row.id, ownerId: Number(row.user_id ?? 0), content: row.content ?? '' })
    const result = await db.prepare('DELETE FROM diaries WHERE id = ?').bind(id).run()
    return (result.meta?.changes ?? 0) > 0 ? 'ok' : 'not_found'
  }
  if (type === 'resources') {
    const row = await db
      .prepare('SELECT id, user_id, url FROM resources WHERE id = ?')
      .bind(id)
      .first<{ id: number; user_id: number | null; url: string }>()
    if (!row) return 'not_found'
    if (options.beforeDelete) await options.beforeDelete({ type, id: row.id, ownerId: Number(row.user_id ?? 0), content: '', extraUrls: row.url ? [row.url] : [] })
    const result = await db.prepare('DELETE FROM resources WHERE id = ?').bind(id).run()
    return (result.meta?.changes ?? 0) > 0 ? 'ok' : 'not_found'
  }
  if (type === 'works') {
    const row = await db
      .prepare('SELECT id, user_id, description, cover FROM works WHERE id = ?')
      .bind(id)
      .first<{ id: number; user_id: number | null; description: string; cover: string }>()
    if (!row) return 'not_found'
    if (options.beforeDelete) await options.beforeDelete({ type, id: row.id, ownerId: Number(row.user_id ?? 0), content: row.description ?? '', extraUrls: row.cover ? [row.cover] : [] })
    const result = await db.prepare('DELETE FROM works WHERE id = ?').bind(id).run()
    return (result.meta?.changes ?? 0) > 0 ? 'ok' : 'not_found'
  }
  return 'not_found'
}

// ── 站点配置（只更新白名单键）────────────────────────────────────────────

export interface SiteConfigEntry {
  key: string
  value: string
  valueType: 'string' | 'json' | 'number' | 'boolean'
}

export async function upsertSiteConfigEntries(db: D1DatabaseLike, entries: SiteConfigEntry[]): Promise<void> {
  const now = nowSql()
  for (const entry of entries) {
    await db
      .prepare(
        `INSERT INTO site_config (config_key, config_value, value_type, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(config_key) DO UPDATE SET config_value = excluded.config_value, value_type = excluded.value_type, updated_at = excluded.updated_at`,
      )
      .bind(entry.key, entry.value, entry.valueType, now)
      .run()
  }
}

function nowSql(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ')
}
