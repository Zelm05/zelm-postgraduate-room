import type { D1DatabaseLike } from '~/types/content'

// 阶段 10（m15996）：个人数据导出与账号注销。
// 导出只取当前用户自己的数据；SELECT 列白名单显式写出，绝不触碰 sessions / token_hash / password_hash / password_salt。
// 注销：users.status='deleted' → 吊销该用户全部 sessions → 逐条回收 diaries/resources/works/posts/comments 附件。

export interface UserExportProfile {
  id: number
  nickname: string
  avatar_url: string
  bio: string
  signature: string
  target_school: string
  target_major: string
  created_at: string
  show_profile: number
  show_diaries: number
  show_resources: number
  show_works: number
}

export interface AccountExport {
  exported_at: string
  profile: UserExportProfile | null
  diaries: Record<string, unknown>[]
  resources: Record<string, unknown>[]
  works: Record<string, unknown>[]
  posts: Record<string, unknown>[]
  comments: Record<string, unknown>[]
  tool_shortcuts: Record<string, unknown>[]
  notifications: Record<string, unknown>[]
}

export interface UserContentCleanupTarget {
  kind: 'diary' | 'resource' | 'work' | 'post' | 'comment'
  id: number
  content: string
  extraUrls: string[]
}

// 显式列白名单：导出结果与 SQL 都不含任何凭据列
export const EXPORT_PROFILE_COLUMNS = 'id, nickname, avatar_url, bio, signature, target_school, target_major, created_at, show_profile, show_diaries, show_resources, show_works'

function parseTags(raw: unknown): string[] {
  if (typeof raw !== 'string') return []
  try {
    const v = JSON.parse(raw)
    return Array.isArray(v) ? v.filter((t): t is string => typeof t === 'string') : []
  } catch {
    return []
  }
}

function withArrayTags(rows: Record<string, unknown>[]): Record<string, unknown>[] {
  return rows.map((row) => (typeof row.tags === 'string' ? { ...row, tags: parseTags(row.tags) } : row))
}

export async function collectUserExport(db: D1DatabaseLike, userId: number): Promise<AccountExport> {
  const profile = await db.prepare('SELECT ' + EXPORT_PROFILE_COLUMNS + ' FROM users WHERE id = ? LIMIT 1').bind(userId).first<UserExportProfile>()

  const [diaries, resources, works, posts, comments, shortcuts, notifications] = await Promise.all([
    db.prepare('SELECT id, title, date, weather, slug, content, published, is_public, created_at FROM diaries WHERE user_id = ? ORDER BY created_at ASC, id ASC').bind(userId).all<Record<string, unknown>>(),
    db.prepare('SELECT id, subject, title, tags, url, published, is_public, created_at FROM resources WHERE user_id = ? ORDER BY created_at ASC, id ASC').bind(userId).all<Record<string, unknown>>(),
    db.prepare('SELECT id, title, description, tags, cover, published, is_public, created_at FROM works WHERE user_id = ? ORDER BY created_at ASC, id ASC').bind(userId).all<Record<string, unknown>>(),
    db.prepare('SELECT id, title, content, tags, cover, status, like_count, comment_count, favorite_count, view_count, pinned, created_at, updated_at FROM posts WHERE author_id = ? ORDER BY created_at ASC, id ASC').bind(userId).all<Record<string, unknown>>(),
    db.prepare('SELECT id, target_type, target_id, content, status, created_at, updated_at FROM comments WHERE author_id = ? ORDER BY created_at ASC, id ASC').bind(userId).all<Record<string, unknown>>(),
    db.prepare('SELECT id, title, url, sort_order, created_at FROM tool_shortcuts WHERE created_by = ? ORDER BY sort_order ASC, id ASC').bind(userId).all<Record<string, unknown>>(),
    db.prepare('SELECT id, type, title, content, link, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC').bind(userId).all<Record<string, unknown>>(),
  ])

  return {
    exported_at: new Date().toISOString(),
    profile: profile ?? null,
    diaries: diaries.results ?? [],
    resources: withArrayTags(resources.results ?? []),
    works: withArrayTags(works.results ?? []),
    posts: withArrayTags(posts.results ?? []),
    comments: comments.results ?? [],
    tool_shortcuts: shortcuts.results ?? [],
    notifications: notifications.results ?? [],
  }
}

/** 收集该用户三类内容 + 帖子 + 评论，供注销时逐个调用附件清理 */
export async function collectUserContentForCleanup(db: D1DatabaseLike, userId: number): Promise<UserContentCleanupTarget[]> {
  const [diaries, resources, works, posts, comments] = await Promise.all([
    db.prepare('SELECT id, content FROM diaries WHERE user_id = ?').bind(userId).all<{ id: number; content: string }>(),
    db.prepare('SELECT id, url FROM resources WHERE user_id = ?').bind(userId).all<{ id: number; url: string }>(),
    db.prepare('SELECT id, description, cover FROM works WHERE user_id = ?').bind(userId).all<{ id: number; description: string; cover: string }>(),
    db.prepare('SELECT id, content FROM posts WHERE author_id = ?').bind(userId).all<{ id: number; content: string }>(),
    db.prepare('SELECT id, content FROM comments WHERE author_id = ?').bind(userId).all<{ id: number; content: string }>(),
  ])
  return [
    ...(diaries.results ?? []).map((r) => ({ kind: 'diary' as const, id: r.id, content: r.content ?? '', extraUrls: [] })),
    ...(resources.results ?? []).map((r) => ({ kind: 'resource' as const, id: r.id, content: '', extraUrls: r.url ? [r.url] : [] })),
    ...(works.results ?? []).map((r) => ({ kind: 'work' as const, id: r.id, content: r.description ?? '', extraUrls: r.cover ? [r.cover] : [] })),
    ...(posts.results ?? []).map((r) => ({ kind: 'post' as const, id: r.id, content: r.content ?? '', extraUrls: [] })),
    ...(comments.results ?? []).map((r) => ({ kind: 'comment' as const, id: r.id, content: r.content ?? '', extraUrls: [] })),
  ]
}

export interface AccountDeleteOptions {
  /** 每个内容块调用一次（handler 传 cleanupContentAttachments 闭包）；失败不阻断注销 */
  cleanup?: (target: UserContentCleanupTarget) => Promise<void>
  now?: () => string
}

export interface AccountDeleteResult {
  ok: true
  cleaned: number
  sessionsRevoked: number
}

export async function deleteUserAccount(db: D1DatabaseLike, userId: number, options: AccountDeleteOptions = {}): Promise<AccountDeleteResult> {
  const targets = await collectUserContentForCleanup(db, userId)
  let cleaned = 0
  if (options.cleanup) {
    for (const target of targets) {
      try {
        await options.cleanup(target)
      } catch {
        // 附件清理失败不阻断注销
      }
      cleaned++
    }
  }

  const now = options.now ? options.now() : new Date().toISOString()
  await db.prepare("UPDATE users SET status = 'deleted', updated_at = ? WHERE id = ?").bind(now, userId).run()
  const sessions = await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId).run()
  return { ok: true, cleaned, sessionsRevoked: Number(sessions.meta?.changes ?? 0) }
}
