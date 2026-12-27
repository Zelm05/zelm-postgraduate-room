import type { D1DatabaseLike, DiarySummary, PublicFeedItem, PublicFeedPage, ResourceItem, SubjectCode, WeatherCode, WorkItem } from '~/types/content'
import { makeExcerpt } from './excerpt'

// v4（D-041）：公共空间「公开内容」聚合流 —— 三表统一按 created_at DESC, id DESC 排序后分页

interface FeedRow {
  kind: 'diary' | 'resource' | 'work'
  id: number
  created_at: string
}

interface DiaryRow {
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

interface ResourceRow {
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

interface WorkRow {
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

function parseTags(raw: string): string[] {
  try {
    const v = JSON.parse(raw)
    return Array.isArray(v) ? v.filter((t): t is string => typeof t === 'string') : []
  } catch {
    return []
  }
}

function placeholders(n: number): string {
  return new Array(n).fill('?').join(', ')
}

export const PUBLIC_FEED_KINDS = ['diary', 'resource', 'work'] as const
export const PUBLIC_FEED_KEYWORD_MAX = 60
export type PublicFeedFilterKind = (typeof PUBLIC_FEED_KINDS)[number]

export interface PublicFeedFilters {
  kind?: PublicFeedFilterKind
  q?: string
}

/** 转义 LIKE 通配符（配合 ESCAPE '\\'）：先把反斜杠自身转义，再转义 % 与 _ */
export function escapeLikePattern(keyword: string): string {
  return keyword.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_')
}

interface FeedBranch {
  kind: PublicFeedFilterKind
  table: string
  showColumn: string
  searchColumns: string[]
}

const FEED_BRANCHES: FeedBranch[] = [
  { kind: 'diary', table: 'diaries', showColumn: 'show_diaries', searchColumns: ['d.title', 'd.content'] },
  { kind: 'resource', table: 'resources', showColumn: 'show_resources', searchColumns: ['r.title', 'r.tags', 'r.url'] },
  { kind: 'work', table: 'works', showColumn: 'show_works', searchColumns: ['w.title', 'w.description', 'w.tags'] },
]

const BRANCH_ALIAS: Record<PublicFeedFilterKind, string> = { diary: 'd', resource: 'r', work: 'w' }

function normalizeFilters(filters: PublicFeedFilters): { branches: FeedBranch[]; pattern: string | null } {
  if (filters.kind !== undefined && !PUBLIC_FEED_KINDS.includes(filters.kind)) {
    throw new Error('kind must be diary | resource | work')
  }
  const branches = filters.kind ? FEED_BRANCHES.filter((b) => b.kind === filters.kind) : FEED_BRANCHES
  const keyword = typeof filters.q === 'string' ? filters.q.trim() : ''
  if (!keyword) return { branches, pattern: null }
  const clipped = Array.from(keyword).slice(0, PUBLIC_FEED_KEYWORD_MAX).join('')
  return { branches, pattern: '%' + escapeLikePattern(clipped) + '%' }
}

export async function listPublicFeed(
  db: D1DatabaseLike,
  page = 1,
  pageSize = 10,
  filters: PublicFeedFilters = {},
): Promise<PublicFeedPage> {
  const safePage = Math.max(Math.trunc(page) || 1, 1)
  const safeSize = Math.min(Math.max(Math.trunc(pageSize) || 10, 1), 50)
  const { branches, pattern } = normalizeFilters(filters)

  // 每个分分支：公开条件 + 用户隐私开关 + 可选关键词（LIKE ... ESCAPE '\'，% _ \ 已转义）
  const branchWhere = (b: FeedBranch): { sql: string; binds: unknown[] } => {
    const alias = BRANCH_ALIAS[b.kind]
    const parts = [`${alias}.published = 1`, `${alias}.is_public = 1`, `u.${b.showColumn} = 1`]
    const binds: unknown[] = []
    if (pattern) {
      parts.push('(' + b.searchColumns.map((c) => `${c} LIKE ? ESCAPE '\\'`).join(' OR ') + ')')
      for (const _ of b.searchColumns) binds.push(pattern)
    }
    return { sql: parts.join(' AND '), binds }
  }

  const countSql = 'SELECT (' + branches
    .map((b) => {
      const alias = BRANCH_ALIAS[b.kind]
      const w = branchWhere(b)
      return `SELECT COUNT(*) FROM ${b.table} ${alias} JOIN users u ON u.id = ${alias}.user_id WHERE ${w.sql}`
    })
    .join(') + (') + ') AS total'
  const countBinds = branches.flatMap((b) => branchWhere(b).binds)
  const countRow = await db.prepare(countSql).bind(...countBinds).first<{ total: number }>()
  const total = Number(countRow?.total ?? 0)
  const offset = (safePage - 1) * safeSize
  if (offset >= total) return { items: [], page: safePage, pageSize: safeSize, total, hasMore: false }

  const unionSql = branches
    .map((b) => {
      const alias = BRANCH_ALIAS[b.kind]
      const w = branchWhere(b)
      return `SELECT '${b.kind}' AS kind, ${alias}.id, ${alias}.created_at FROM ${b.table} ${alias} JOIN users u ON u.id = ${alias}.user_id WHERE ${w.sql}`
    })
    .join(' UNION ALL ')
  const unionBinds = branches.flatMap((b) => branchWhere(b).binds)
  const { results: rows } = await db
    .prepare(`SELECT kind, id, created_at FROM (${unionSql}) ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`)
    .bind(...unionBinds, safeSize, offset)
    .all<FeedRow>()

  const diaryIds = rows.filter((r) => r.kind === 'diary').map((r) => r.id)
  const resourceIds = rows.filter((r) => r.kind === 'resource').map((r) => r.id)
  const workIds = rows.filter((r) => r.kind === 'work').map((r) => r.id)

  const [diaryRes, resourceRes, workRes] = await Promise.all([
    diaryIds.length
      ? db.prepare(`SELECT id, title, date, weather, slug, content, user_id, published, is_public FROM diaries WHERE id IN (${placeholders(diaryIds.length)})`).bind(...diaryIds).all<DiaryRow>()
      : Promise.resolve({ results: [] as DiaryRow[] }),
    resourceIds.length
      ? db.prepare(`SELECT id, subject, title, tags, url, created_at, user_id, published, is_public FROM resources WHERE id IN (${placeholders(resourceIds.length)})`).bind(...resourceIds).all<ResourceRow>()
      : Promise.resolve({ results: [] as ResourceRow[] }),
    workIds.length
      ? db.prepare(`SELECT id, title, description, tags, cover, created_at, user_id, published, is_public FROM works WHERE id IN (${placeholders(workIds.length)})`).bind(...workIds).all<WorkRow>()
      : Promise.resolve({ results: [] as WorkRow[] }),
  ])

  const diaryById = new Map<number, DiarySummary>(
    diaryRes.results.map((row) => [row.id, { ...row, content: makeExcerpt(row.content, 80) }]),
  )
  const resourceById = new Map<number, ResourceItem>(
    resourceRes.results.map((row) => [row.id, { ...row, tags: parseTags(row.tags) }]),
  )
  const workById = new Map<number, WorkItem>(
    workRes.results.map((row) => [row.id, { ...row, tags: parseTags(row.tags) }]),
  )

  const items: PublicFeedItem[] = []
  for (const row of rows) {
    if (row.kind === 'diary') {
      const diary = diaryById.get(row.id)
      if (diary) items.push({ kind: 'diary', id: row.id, created_at: row.created_at, diary })
    } else if (row.kind === 'resource') {
      const resource = resourceById.get(row.id)
      if (resource) items.push({ kind: 'resource', id: row.id, created_at: row.created_at, resource })
    } else {
      const work = workById.get(row.id)
      if (work) items.push({ kind: 'work', id: row.id, created_at: row.created_at, work })
    }
  }

  return { items, page: safePage, pageSize: safeSize, total, hasMore: offset + rows.length < total }
}
