import { makeExcerpt } from './excerpt'
import type { D1DatabaseLike, DiaryDetail, DiarySummary, WeatherCode } from '~/types/content'

interface SummaryRow {
  id: number
  title: string
  date: string
  weather: WeatherCode
  slug: string
  content: string
  user_id: number
  published: number
  is_public: number
}

const SUMMARY_COLUMNS = 'id, title, date, weather, slug, content, user_id, published, is_public'
const PUBLIC_CLAUSE = 'published = 1 AND is_public = 1'

export interface ContentListOptions {
  /** public = 公开广场（published=1 AND is_public=1）；mine = 我的空间（仅自己的全部内容） */
  scope?: 'public' | 'mine'
  /** public 视图下只看某位作者（/u/:userId 三区块） */
  authorId?: number | null
}

// 首页最新 N 条公开精选（默认 2 条，摘要 60 字）：永远是 published = 1 AND is_public = 1，不含任何私有内容
export async function getHomeDiaries(db: D1DatabaseLike, limit = 2, _viewerId: number | null = null): Promise<DiarySummary[]> {
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 2, 1), 50)
  const { results } = await db
    .prepare(`SELECT ${SUMMARY_COLUMNS} FROM diaries WHERE ${PUBLIC_CLAUSE} ORDER BY date DESC, created_at DESC, id DESC LIMIT ?`)
    .bind(safeLimit)
    .all<SummaryRow>()
  return results.map((row) => ({ ...row, content: makeExcerpt(row.content, 60) }))
}

// 日记列表（摘要 80 字）：可见性条件写进 SQL（D-037）
export async function getDiaries(db: D1DatabaseLike, viewerId: number | null, options: ContentListOptions = {}): Promise<DiarySummary[]> {
  const scope = options.scope ?? 'public'
  if (scope === 'mine') {
    if (!viewerId) return []
    const { results } = await db
      .prepare(`SELECT ${SUMMARY_COLUMNS} FROM diaries WHERE user_id = ? ORDER BY date DESC, created_at DESC, id DESC`)
      .bind(viewerId)
      .all<SummaryRow>()
    return results.map((row) => ({ ...row, content: makeExcerpt(row.content, 80) }))
  }
  if (options.authorId) {
    // v9 D-047：作者关闭 show_diaries 时列表对他人返回空（作者本人仍可读）
    if (options.authorId !== viewerId) {
      const flag = await db
        .prepare('SELECT show_diaries FROM users WHERE id = ? LIMIT 1')
        .bind(options.authorId)
        .first<{ show_diaries: number }>()
      if (!flag || flag.show_diaries === 0) return []
    }
    const { results } = await db
      .prepare(`SELECT ${SUMMARY_COLUMNS} FROM diaries WHERE ${PUBLIC_CLAUSE} AND user_id = ? ORDER BY date DESC, created_at DESC, id DESC`)
      .bind(options.authorId)
      .all<SummaryRow>()
    return results.map((row) => ({ ...row, content: makeExcerpt(row.content, 80) }))
  }
  const { results } = await db
    .prepare(`SELECT ${SUMMARY_COLUMNS} FROM diaries WHERE ${PUBLIC_CLAUSE} ORDER BY date DESC, created_at DESC, id DESC`)
    .all<SummaryRow>()
  return results.map((row) => ({ ...row, content: makeExcerpt(row.content, 80) }))
}

// 详情：公开内容任何人可读；作者本人可读自己的全部（草稿 / 私有）；其余一律 null（404，不泄露存在性）
export async function getDiaryBySlug(db: D1DatabaseLike, slug: string, viewerId: number | null = null): Promise<DiaryDetail | null> {
  const row = await db
    .prepare(`SELECT id, title, date, weather, slug, content, created_at, user_id, published, is_public FROM diaries WHERE slug = ? AND ((${PUBLIC_CLAUSE} AND EXISTS (SELECT 1 FROM users u WHERE u.id = diaries.user_id AND u.show_diaries = 1)) OR user_id = ?)`)
    .bind(slug, viewerId ?? 0)
    .first<DiaryDetail>()
  return row ?? null
}

// ── 写操作（D-037：user_id 一律取当前登录用户；非作者 403；不存在 404）────────────────────────

export type WriteResult<T> = { status: 'ok'; data: T } | { status: 'not_found' } | { status: 'forbidden' }

export interface DiaryInput {
  title: string
  date: string
  content: string
  weather: WeatherCode
  published: number
  is_public: number
}

interface DiaryRow extends DiaryInput {
  id: number
  slug: string
  created_at: string
  user_id: number
}

async function slugExists(db: D1DatabaseLike, slug: string): Promise<boolean> {
  const row = await db.prepare('SELECT id FROM diaries WHERE slug = ? LIMIT 1').bind(slug).first<{ id: number }>()
  return !!row
}

// 服务端生成合法 slug（[a-z0-9-]，以字母数字开头）：日期 + 随机后缀；重复加短后缀重试
async function generateSlug(db: D1DatabaseLike, date: string): Promise<string> {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : 'diary'
  for (let i = 0; i < 8; i++) {
    const suffix = Math.random().toString(36).slice(2, 8).padEnd(6, '0')
    const candidate = `${day}-${suffix}`
    if (!(await slugExists(db, candidate))) return candidate
  }
  return `${day}-${Date.now().toString(36)}`
}

export async function createDiary(db: D1DatabaseLike, userId: number, input: DiaryInput): Promise<DiaryDetail> {
  const slug = await generateSlug(db, input.date)
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
  const res = await db
    .prepare('INSERT INTO diaries (title, date, content, weather, slug, published, created_at, user_id, is_public) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(input.title, input.date, input.content, input.weather, slug, input.published, now, userId, input.is_public)
    .run()
  const id = Number(res.meta?.last_row_id ?? 0)
  const row = await db
    .prepare('SELECT id, title, date, weather, slug, content, created_at, user_id, published, is_public FROM diaries WHERE id = ?')
    .bind(id)
    .first<DiaryDetail>()
  return row!
}

async function findDiaryRow(db: D1DatabaseLike, slug: string): Promise<DiaryRow | null> {
  const row = await db
    .prepare('SELECT id, title, date, content, weather, slug, published, is_public, created_at, user_id FROM diaries WHERE slug = ?')
    .bind(slug)
    .first<DiaryRow>()
  return row ?? null
}

export async function updateDiary(db: D1DatabaseLike, slug: string, userId: number, input: DiaryInput): Promise<WriteResult<DiaryDetail>> {
  const row = await findDiaryRow(db, slug)
  if (!row) return { status: 'not_found' }
  if (row.user_id !== userId) return { status: 'forbidden' }
  await db
    .prepare('UPDATE diaries SET title = ?, date = ?, content = ?, weather = ?, published = ?, is_public = ? WHERE id = ? AND user_id = ?')
    .bind(input.title, input.date, input.content, input.weather, input.published, input.is_public, row.id, userId)
    .run()
  const updated = await db
    .prepare('SELECT id, title, date, weather, slug, content, created_at, user_id, published, is_public FROM diaries WHERE id = ?')
    .bind(row.id)
    .first<DiaryDetail>()
  return { status: 'ok', data: updated! }
}

/** 删除前可读到的归属信息（阶段 8：供附件级联清理使用） */
export interface DiaryDeleteTarget {
  id: number
  userId: number
  content: string
}

// 删除策略（D-037）：作者本人物理删除；下线/草稿走 published = 0（PUT 切换）
// 阶段 8：beforeDelete 在权限校验通过、记录删除之前调用（附件清理失败不影响删除）
export async function deleteDiary(
  db: D1DatabaseLike,
  slug: string,
  userId: number,
  options: { beforeDelete?: (target: DiaryDeleteTarget) => Promise<void> } = {},
): Promise<WriteResult<{ id: number }>> {
  const row = await findDiaryRow(db, slug)
  if (!row) return { status: 'not_found' }
  if (row.user_id !== userId) return { status: 'forbidden' }
  if (options.beforeDelete) await options.beforeDelete({ id: row.id, userId: row.user_id, content: row.content })
  await db.prepare('DELETE FROM diaries WHERE id = ? AND user_id = ?').bind(row.id, userId).run()
  return { status: 'ok', data: { id: row.id } }
}
