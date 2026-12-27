import type { D1DatabaseLike, ResourceItem, SubjectCode } from '~/types/content'
import { SUBJECT_CODES } from '~/types/content'

interface Row {
  id: number
  subject: SubjectCode
  title: string
  tags: string
  url: string
  created_at: string
  user_id: number
  published: number
  is_public: number
}

const PUBLIC_CLAUSE = 'published = 1 AND is_public = 1'
const COLUMNS = 'id, subject, title, tags, url, created_at, user_id, published, is_public'

function parseTags(raw: string): string[] {
  try {
    const v = JSON.parse(raw)
    return Array.isArray(v) ? v.filter((t): t is string => typeof t === 'string') : []
  } catch {
    return []
  }
}

export interface ResourceListOptions {
  scope?: 'public' | 'mine'
  authorId?: number | null
}

// 资料列表：可见性条件写进 SQL（D-037）；subject 经枚举白名单校验，非法/缺省视为未筛选
export async function getResources(db: D1DatabaseLike, subject?: string | null, viewerId: number | null = null, options: ResourceListOptions = {}): Promise<ResourceItem[]> {
  const valid = typeof subject === 'string' && (SUBJECT_CODES as string[]).includes(subject)
  const scope = options.scope ?? 'public'
  const conds: string[] = []
  const binds: unknown[] = []
  if (scope === 'mine') {
    if (!viewerId) return []
    conds.push('user_id = ?'); binds.push(viewerId)
  } else {
    conds.push(PUBLIC_CLAUSE)
    if (options.authorId) {
      // v9 D-047：作者关闭 show_resources 时列表对他人返回空（作者本人仍可读）
      if (options.authorId !== viewerId) {
        const flag = await db.prepare('SELECT show_resources FROM users WHERE id = ? LIMIT 1').bind(options.authorId).first<{ show_resources: number }>()
        if (!flag || flag.show_resources === 0) return []
      }
      conds.push('user_id = ?'); binds.push(options.authorId)
    }
  }
  if (valid) { conds.push('subject = ?'); binds.push(subject) }
  const sql = `SELECT ${COLUMNS} FROM resources WHERE ${conds.join(' AND ')} ORDER BY created_at DESC, id DESC`
  const { results } = await db.prepare(sql).bind(...binds).all<Row>()
  return results.map((row) => ({ ...row, tags: parseTags(row.tags) }))
}

// 详情：公开内容任何人可读；作者本人可读自己的全部；其余 null（404）
export async function getResourceById(db: D1DatabaseLike, id: number, viewerId: number | null = null): Promise<ResourceItem | null> {
  const row = await db
    .prepare(`SELECT ${COLUMNS} FROM resources WHERE id = ? AND ((${PUBLIC_CLAUSE} AND EXISTS (SELECT 1 FROM users u WHERE u.id = resources.user_id AND u.show_resources = 1)) OR user_id = ?)`)
    .bind(id, viewerId ?? 0)
    .first<Row>()
  return row ? { ...row, tags: parseTags(row.tags) } : null
}

// ── 写操作（D-037）──────────────────────────────────────────────

export type WriteResult<T> = { status: 'ok'; data: T } | { status: 'not_found' } | { status: 'forbidden' }

export interface ResourceInput {
  subject: SubjectCode
  title: string
  tags: string[]
  url: string
  published: number
  is_public: number
}

export async function createResource(db: D1DatabaseLike, userId: number, input: ResourceInput): Promise<ResourceItem> {
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
  const res = await db
    .prepare('INSERT INTO resources (subject, title, tags, url, published, created_at, user_id, is_public) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(input.subject, input.title, JSON.stringify(input.tags), input.url, input.published, now, userId, input.is_public)
    .run()
  const id = Number(res.meta?.last_row_id ?? 0)
  const row = await db
    .prepare(`SELECT ${COLUMNS} FROM resources WHERE id = ?`)
    .bind(id)
    .first<Row>()
  return { ...row!, tags: parseTags(row!.tags) }
}

async function findResourceRow(db: D1DatabaseLike, id: number): Promise<Row | null> {
  const row = await db.prepare(`SELECT ${COLUMNS} FROM resources WHERE id = ?`).bind(id).first<Row>()
  return row ?? null
}

export async function updateResource(db: D1DatabaseLike, id: number, userId: number, input: ResourceInput): Promise<WriteResult<ResourceItem>> {
  const row = await findResourceRow(db, id)
  if (!row) return { status: 'not_found' }
  if (row.user_id !== userId) return { status: 'forbidden' }
  await db
    .prepare('UPDATE resources SET subject = ?, title = ?, tags = ?, url = ?, published = ?, is_public = ? WHERE id = ? AND user_id = ?')
    .bind(input.subject, input.title, JSON.stringify(input.tags), input.url, input.published, input.is_public, id, userId)
    .run()
  const updated = await findResourceRow(db, id)
  return { status: 'ok', data: { ...updated!, tags: parseTags(updated!.tags) } }
}

/** 删除前可读到的归属信息（阶段 8：资料关联附件 URL 存于 url 列） */
export interface ResourceDeleteTarget {
  id: number
  userId: number
  url: string
}

export async function deleteResource(
  db: D1DatabaseLike,
  id: number,
  userId: number,
  options: { beforeDelete?: (target: ResourceDeleteTarget) => Promise<void> } = {},
): Promise<WriteResult<{ id: number }>> {
  const row = await findResourceRow(db, id)
  if (!row) return { status: 'not_found' }
  if (row.user_id !== userId) return { status: 'forbidden' }
  if (options.beforeDelete) await options.beforeDelete({ id: row.id, userId: row.user_id, url: row.url })
  await db.prepare('DELETE FROM resources WHERE id = ? AND user_id = ?').bind(id, userId).run()
  return { status: 'ok', data: { id } }
}
