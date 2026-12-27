import type { D1DatabaseLike } from '~/types/content'

export interface AnnouncementRow {
  id: number
  title: string
  content: string
  pinned: number
  active: number
  author_id: number
  created_at: string
  updated_at: string
}

export interface AnnouncementItem {
  id: number
  title: string
  content: string
  pinned: boolean
  created_at: string
}

export interface AnnouncementAdminItem extends AnnouncementItem {
  active: boolean
  author_id: number
  updated_at: string
}

export interface AnnouncementInput {
  title: string
  content: string
  pinned: boolean
  active: boolean
}

const ADMIN_COLUMNS = 'id, title, content, pinned, active, author_id, created_at, updated_at'

function nowSql(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ')
}

function toAdminItem(row: AnnouncementRow): AnnouncementAdminItem {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    pinned: row.pinned === 1,
    active: row.active === 1,
    author_id: row.author_id,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

// 只取启用中的公告：置顶优先，再按创建时间倒序；参数化查询（无动态拼接）
export async function listActiveAnnouncements(db: D1DatabaseLike): Promise<AnnouncementItem[]> {
  const { results } = await db
    .prepare(
      'SELECT id, title, content, pinned, created_at FROM announcements WHERE active = ? ORDER BY pinned DESC, created_at DESC, id DESC LIMIT ?',
    )
    .bind(1, 20)
    .all<AnnouncementRow>()

  return results.map((row) => ({
    id: row.id,
    title: row.title,
    content: row.content,
    pinned: row.pinned === 1,
    created_at: row.created_at,
  }))
}

// 管理后台列表：含停用公告（阶段 6 公告管理）
export async function listAllAnnouncements(db: D1DatabaseLike): Promise<AnnouncementAdminItem[]> {
  const { results } = await db
    .prepare(
      'SELECT ' + ADMIN_COLUMNS + ' FROM announcements ORDER BY pinned DESC, created_at DESC, id DESC LIMIT ?',
    )
    .bind(200)
    .all<AnnouncementRow>()
  return results.map(toAdminItem)
}

export async function getAnnouncementById(db: D1DatabaseLike, id: number): Promise<AnnouncementAdminItem | null> {
  const row = await db
    .prepare('SELECT ' + ADMIN_COLUMNS + ' FROM announcements WHERE id = ? LIMIT 1')
    .bind(id)
    .first<AnnouncementRow>()
  return row ? toAdminItem(row) : null
}

export async function createAnnouncement(
  db: D1DatabaseLike,
  authorId: number,
  input: AnnouncementInput,
): Promise<AnnouncementAdminItem> {
  const now = nowSql()
  const created = await db
    .prepare(
      'INSERT INTO announcements (title, content, pinned, active, author_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id',
    )
    .bind(input.title, input.content, input.pinned ? 1 : 0, input.active ? 1 : 0, authorId, now, now)
    .first<{ id: number }>()
  const id = created?.id
  if (!id) throw new Error('createAnnouncement failed')
  const item = await getAnnouncementById(db, id)
  if (!item) throw new Error('createAnnouncement readback failed')
  return item
}

export async function updateAnnouncement(
  db: D1DatabaseLike,
  id: number,
  input: AnnouncementInput,
): Promise<AnnouncementAdminItem | null> {
  const existing = await getAnnouncementById(db, id)
  if (!existing) return null
  await db
    .prepare('UPDATE announcements SET title = ?, content = ?, pinned = ?, active = ?, updated_at = ? WHERE id = ?')
    .bind(input.title, input.content, input.pinned ? 1 : 0, input.active ? 1 : 0, nowSql(), id)
    .run()
  return getAnnouncementById(db, id)
}

export async function deleteAnnouncement(db: D1DatabaseLike, id: number): Promise<boolean> {
  const existing = await getAnnouncementById(db, id)
  if (!existing) return false
  await db.prepare('DELETE FROM announcements WHERE id = ?').bind(id).run()
  return true
}

export async function toggleAnnouncement(db: D1DatabaseLike, id: number): Promise<AnnouncementAdminItem | null> {
  const existing = await getAnnouncementById(db, id)
  if (!existing) return null
  await db
    .prepare('UPDATE announcements SET active = ?, updated_at = ? WHERE id = ?')
    .bind(existing.active ? 0 : 1, nowSql(), id)
    .run()
  return getAnnouncementById(db, id)
}
