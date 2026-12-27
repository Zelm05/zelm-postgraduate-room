import type { D1DatabaseLike, WorkItem } from '~/types/content'

interface Row {
  id: number
  title: string
  description: string
  tags: string
  cover: string
  created_at: string
  user_id: number
  published: number
  is_public: number
}

const PUBLIC_CLAUSE = 'published = 1 AND is_public = 1'
const COLUMNS = 'id, title, description, tags, cover, created_at, user_id, published, is_public'

function parseTags(raw: string): string[] {
  try {
    const v = JSON.parse(raw)
    return Array.isArray(v) ? v.filter((t): t is string => typeof t === 'string') : []
  } catch {
    return []
  }
}

export interface WorkListOptions {
  scope?: 'public' | 'mine'
  authorId?: number | null
}

// works 表无 slug 列（DATABASE.md §2.6）：对外详情标识 slug 即 works.id 的十进制字符串（D-019）
// 详情：公开内容任何人可读；作者本人可读自己的全部；其余 null（404）
export async function getWorkBySlug(db: D1DatabaseLike, slug: string, viewerId: number | null = null): Promise<WorkItem | null> {
  if (!/^[1-9][0-9]*$/.test(slug)) return null
  const id = Number(slug)
  if (!Number.isSafeInteger(id)) return null
  const row = await db
    .prepare(`SELECT ${COLUMNS} FROM works WHERE id = ? AND ((${PUBLIC_CLAUSE} AND EXISTS (SELECT 1 FROM users u WHERE u.id = works.user_id AND u.show_works = 1)) OR user_id = ?)`)
    .bind(id, viewerId ?? 0)
    .first<Row>()
  return row ? { ...row, tags: parseTags(row.tags) } : null
}

// 作品列表：可见性条件写进 SQL（D-037）
export async function getWorks(db: D1DatabaseLike, viewerId: number | null = null, options: WorkListOptions = {}): Promise<WorkItem[]> {
  const scope = options.scope ?? 'public'
  let sql: string
  let binds: unknown[] = []
  if (scope === 'mine') {
    if (!viewerId) return []
    sql = `SELECT ${COLUMNS} FROM works WHERE user_id = ? ORDER BY created_at DESC, id DESC`
    binds = [viewerId]
  } else if (options.authorId) {
    // v9 D-047：作者关闭 show_works 时列表对他人返回空（作者本人仍可读）
    if (options.authorId !== viewerId) {
      const flag = await db.prepare('SELECT show_works FROM users WHERE id = ? LIMIT 1').bind(options.authorId).first<{ show_works: number }>()
      if (!flag || flag.show_works === 0) return []
    }
    sql = `SELECT ${COLUMNS} FROM works WHERE ${PUBLIC_CLAUSE} AND user_id = ? ORDER BY created_at DESC, id DESC`
    binds = [options.authorId]
  } else {
    sql = `SELECT ${COLUMNS} FROM works WHERE ${PUBLIC_CLAUSE} ORDER BY created_at DESC, id DESC`
  }
  const { results } = await db.prepare(sql).bind(...binds).all<Row>()
  return results.map((row) => ({ ...row, tags: parseTags(row.tags) }))
}

// ── 写操作（D-037）──────────────────────────────────────────────

export type WriteResult<T> = { status: 'ok'; data: T } | { status: 'not_found' } | { status: 'forbidden' }

export interface WorkInput {
  title: string
  description: string
  tags: string[]
  cover: string
  published: number
  is_public: number
}

export async function createWork(db: D1DatabaseLike, userId: number, input: WorkInput): Promise<WorkItem> {
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
  const res = await db
    .prepare('INSERT INTO works (title, description, tags, cover, published, created_at, user_id, is_public) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(input.title, input.description, JSON.stringify(input.tags), input.cover, input.published, now, userId, input.is_public)
    .run()
  const id = Number(res.meta?.last_row_id ?? 0)
  const row = await db.prepare(`SELECT ${COLUMNS} FROM works WHERE id = ?`).bind(id).first<Row>()
  return { ...row!, tags: parseTags(row!.tags) }
}

async function findWorkRow(db: D1DatabaseLike, id: number): Promise<Row | null> {
  const row = await db.prepare(`SELECT ${COLUMNS} FROM works WHERE id = ?`).bind(id).first<Row>()
  return row ?? null
}

export async function updateWork(db: D1DatabaseLike, id: number, userId: number, input: WorkInput): Promise<WriteResult<WorkItem>> {
  const row = await findWorkRow(db, id)
  if (!row) return { status: 'not_found' }
  if (row.user_id !== userId) return { status: 'forbidden' }
  await db
    .prepare('UPDATE works SET title = ?, description = ?, tags = ?, cover = ?, published = ?, is_public = ? WHERE id = ? AND user_id = ?')
    .bind(input.title, input.description, JSON.stringify(input.tags), input.cover, input.published, input.is_public, id, userId)
    .run()
  const updated = await findWorkRow(db, id)
  return { status: 'ok', data: { ...updated!, tags: parseTags(updated!.tags) } }
}

/** 删除前可读到的归属信息（阶段 8：作品关联附件在 description 标记与 cover） */
export interface WorkDeleteTarget {
  id: number
  userId: number
  description: string
  cover: string
}

export async function deleteWork(
  db: D1DatabaseLike,
  id: number,
  userId: number,
  options: { beforeDelete?: (target: WorkDeleteTarget) => Promise<void> } = {},
): Promise<WriteResult<{ id: number }>> {
  const row = await findWorkRow(db, id)
  if (!row) return { status: 'not_found' }
  if (row.user_id !== userId) return { status: 'forbidden' }
  if (options.beforeDelete) await options.beforeDelete({ id: row.id, userId: row.user_id, description: row.description, cover: row.cover })
  await db.prepare('DELETE FROM works WHERE id = ? AND user_id = ?').bind(id, userId).run()
  return { status: 'ok', data: { id } }
}
