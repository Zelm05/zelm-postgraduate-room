import { makeExcerpt } from './excerpt'
import { likePattern } from '~/utils/search'
import { createNotification } from './notifications'
import { awardBadgesForUser } from './f4'
import type { D1DatabaseLike } from '~/types/content'

// v2 R5 社区查询（v6 D-044 收敛，阶段 10 去歧义槽位）：tab = latest / hot / mine；置顶 p.pinned DESC 恒在最前；排序档 latest / hot
// listPosts 支持 q 关键词过滤（F1）：title / content / tags 三列 LIKE ? ESCAPE '\'，与 COUNT 共用 whereSql；公开内容聚合流仍走 /api/public-feed?q=
// 帖子列表/详情/发帖/点赞/收藏/评论（可见性：posts.status='visible'、comments.status='visible'）

export const POST_TABS = ['latest', 'hot', 'mine'] as const
export type PostTab = (typeof POST_TABS)[number]
export const POST_SORTS = ['latest', 'hot'] as const
export type PostSort = (typeof POST_SORTS)[number]

export interface PostAuthor {
  id: number
  nickname: string
  avatar_url: string
  target_school: string
  target_major: string
  bio: string
}

export interface PostListItem {
  id: number
  title: string
  excerpt: string
  tags: string[]
  cover: string
  author: PostAuthor
  like_count: number
  comment_count: number
  favorite_count: number
  view_count: number
  created_at: string
  pinned: boolean
  liked: boolean
  favorited: boolean
}

export interface PostDetail extends PostListItem {
  content: string
  updated_at: string
}

export interface PostCommentItem {
  id: number
  content: string
  created_at: string
  author: { id: number; nickname: string; avatar_url: string }
  is_mine: boolean
}

interface PostRow {
  id: number
  title: string
  content: string
  tags: string
  cover: string
  like_count: number
  comment_count: number
  favorite_count: number
  view_count: number
  created_at: string
  updated_at?: string
  pinned: number
  author_id: number
  author_nickname: string
  author_avatar: string
  author_school: string
  author_major: string
  author_bio: string
  liked: number
  favorited: number
}

const POST_SELECT = "SELECT p.id, p.title, p.content, p.tags, p.cover, p.like_count, p.comment_count, p.favorite_count, p.view_count, p.created_at, p.updated_at, p.pinned, u.id AS author_id, u.nickname AS author_nickname, u.avatar_url AS author_avatar, u.target_school AS author_school, u.target_major AS author_major, u.bio AS author_bio, EXISTS(SELECT 1 FROM post_likes l WHERE l.post_id = p.id AND l.user_id = ?) AS liked, EXISTS(SELECT 1 FROM post_favorites fv WHERE fv.post_id = p.id AND fv.user_id = ?) AS favorited FROM posts p JOIN users u ON u.id = p.author_id"

export function parseTags(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((t): t is string => typeof t === 'string')
  } catch {
    return []
  }
}

function toDate(row: PostRow, viewerId: number | null): PostListItem {
  return {
    id: row.id,
    title: row.title,
    excerpt: makeExcerpt(row.content, 120),
    tags: parseTags(row.tags),
    cover: row.cover,
    author: {
      id: row.author_id,
      nickname: row.author_nickname,
      avatar_url: row.author_avatar,
      target_school: row.author_school,
      target_major: row.author_major,
      bio: row.author_bio,
    },
    like_count: Number(row.like_count),
    comment_count: Number(row.comment_count),
    favorite_count: Number(row.favorite_count),
    view_count: Number(row.view_count),
    created_at: row.created_at,
    pinned: Boolean(row.pinned),
    liked: Boolean(row.liked) && viewerId != null,
    favorited: Boolean(row.favorited) && viewerId != null,
  }
}

export interface ListPostsOptions {
  tab: PostTab
  viewerId: number | null
  page: number
  pageSize: number
  /** 排序档（v6 D-044）：hot = 点赞+评论数；latest = 创建时间。缺省按 tab 推导（hot→hot，其余 latest） */
  sort?: PostSort
  /** 关键词（F1）：title/content/tags LIKE 模糊匹配；由调用方用 normalizeKeyword 归一化 */
  q?: string
}

export async function listPosts(
  db: D1DatabaseLike,
  opts: ListPostsOptions,
): Promise<{ items: PostListItem[]; page: number; pageSize: number; total: number; hasMore: boolean }> {
  const page = Math.max(1, Math.trunc(opts.page) || 1)
  const pageSize = Math.min(Math.max(Math.trunc(opts.pageSize) || 10, 1), 50)
  const viewer = opts.viewerId ?? 0

  const where: string[] = ["p.status = 'visible'"]
  const binds: unknown[] = []

  if (opts.tab === 'mine') {
    where.push('p.author_id = ?')
    binds.push(viewer)
  }
  const keyword = typeof opts.q === 'string' ? opts.q.trim() : ''
  if (keyword) {
    const pattern = likePattern(keyword)
    if (pattern) {
      where.push("(p.title LIKE ? ESCAPE '\\' OR p.content LIKE ? ESCAPE '\\' OR p.tags LIKE ? ESCAPE '\\')")
      binds.push(pattern, pattern, pattern)
    }
  }

  const whereSql = where.join(' AND ')
  const sort: PostSort = opts.sort ?? (opts.tab === 'hot' ? 'hot' : 'latest')
  const orderSql = sort === 'hot'
    ? 'p.pinned DESC, p.like_count + p.comment_count DESC, p.created_at DESC, p.id DESC'
    : 'p.pinned DESC, p.created_at DESC, p.id DESC'

  const totalRow = await db
    .prepare('SELECT COUNT(*) AS total FROM posts p JOIN users u ON u.id = p.author_id WHERE ' + whereSql)
    .bind(...binds)
    .first<{ total: number }>()
  const total = Number(totalRow?.total ?? 0)

  const { results } = await db
    .prepare(POST_SELECT + ' WHERE ' + whereSql + ' ORDER BY ' + orderSql + ' LIMIT ? OFFSET ?')
    .bind(viewer, viewer, ...binds, pageSize, (page - 1) * pageSize)
    .all<PostRow>()

  const items = results.map((row) => toDate(row, opts.viewerId))
  return { items, page, pageSize, total, hasMore: page * pageSize < total }
}

export async function getPostById(db: D1DatabaseLike, id: number, viewerId: number | null): Promise<PostDetail | null> {
  const viewer = viewerId ?? 0
  const row = await db
    .prepare(POST_SELECT + " WHERE p.id = ? AND p.status = 'visible' LIMIT 1")
    .bind(viewer, viewer, id)
    .first<PostRow>()
  if (!row) return null
  return {
    ...toDate(row, viewerId),
    content: row.content,
    updated_at: row.updated_at ?? row.created_at,
  }
}

export interface CreatePostInput {
  title: string
  content: string
  tags: string[]
  cover: string
}

export async function createPost(db: D1DatabaseLike, authorId: number, input: CreatePostInput): Promise<PostDetail> {
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
  const created = await db
    .prepare('INSERT INTO posts (author_id, title, content, tags, cover, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(authorId, input.title, input.content, JSON.stringify(input.tags), input.cover, 'visible', now, now)
    .first<{ id: number }>()
  const id = created?.id
  if (!id) throw new Error('createPost failed')
  const post = await getPostById(db, id, authorId)
  if (!post) throw new Error('createPost readback failed')
  await awardBadgesForUser(db, authorId, 'post_count')
  return post
}

// 站长置顶（v6 D-044）：pinned 0|1，只对 status='visible' 的帖子生效
export async function setPostPinned(db: D1DatabaseLike, postId: number, pinned: boolean): Promise<{ id: number; pinned: boolean } | null> {
  const row = await db
    .prepare("SELECT id FROM posts WHERE id = ? AND status = 'visible'")
    .bind(postId)
    .first<{ id: number }>()
  if (!row) return null
  await db.prepare('UPDATE posts SET pinned = ? WHERE id = ?').bind(pinned ? 1 : 0, postId).run()
  return { id: postId, pinned }
}

// 点赞切换：已赞则取消，否则点赞；计数按实际行数回写，避免漂移
export async function togglePostLike(
  db: D1DatabaseLike,
  postId: number,
  userId: number,
): Promise<{ liked: boolean; like_count: number } | null> {
  const post = await db
    .prepare("SELECT id, author_id, title FROM posts WHERE id = ? AND status = 'visible'")
    .bind(postId)
    .first<{ id: number; author_id: number; title: string }>()
  if (!post) return null

  const existing = await db
    .prepare('SELECT id FROM post_likes WHERE post_id = ? AND user_id = ? LIMIT 1')
    .bind(postId, userId)
    .first<{ id: number }>()

  let liked: boolean
  if (existing) {
    await db.prepare('DELETE FROM post_likes WHERE id = ?').bind(existing.id).run()
    liked = false
  } else {
    await db.prepare('INSERT OR IGNORE INTO post_likes (post_id, user_id) VALUES (?, ?)').bind(postId, userId).run()
    liked = true
    if (post.author_id !== userId) {
      await createNotification(db, {
        userId: post.author_id,
        actorId: userId,
        type: 'like',
        title: '收到一个赞',
        content: '你的帖子「' + post.title.slice(0, 40) + '」收到了一个赞',
        link: '/community/' + postId,
      })
    }
  }

  const countRow = await db
    .prepare('SELECT COUNT(*) AS c FROM post_likes WHERE post_id = ?')
    .bind(postId)
    .first<{ c: number }>()
  const likeCount = Number(countRow?.c ?? 0)
  await db
    .prepare('UPDATE posts SET like_count = ?, updated_at = ? WHERE id = ?')
    .bind(likeCount, new Date().toISOString().slice(0, 19).replace('T', ' '), postId)
    .run()
  if (liked) await awardBadgesForUser(db, post.author_id, 'like_received')
  return { liked, like_count: likeCount }
}

export async function togglePostFavorite(
  db: D1DatabaseLike,
  postId: number,
  userId: number,
): Promise<{ favorited: boolean; favorite_count: number } | null> {
  const post = await db
    .prepare("SELECT id, author_id, title FROM posts WHERE id = ? AND status = 'visible'")
    .bind(postId)
    .first<{ id: number; author_id: number; title: string }>()
  if (!post) return null

  const existing = await db
    .prepare('SELECT id FROM post_favorites WHERE post_id = ? AND user_id = ? LIMIT 1')
    .bind(postId, userId)
    .first<{ id: number }>()

  let favorited: boolean
  if (existing) {
    await db.prepare('DELETE FROM post_favorites WHERE id = ?').bind(existing.id).run()
    favorited = false
  } else {
    await db.prepare('INSERT OR IGNORE INTO post_favorites (post_id, user_id) VALUES (?, ?)').bind(postId, userId).run()
    favorited = true
    if (post.author_id !== userId) {
      await createNotification(db, {
        userId: post.author_id,
        actorId: userId,
        type: 'favorite',
        title: '帖子被收藏',
        content: '你的帖子「' + post.title.slice(0, 40) + '」被收藏了',
        link: '/community/' + postId,
      })
    }
  }

  const countRow = await db
    .prepare('SELECT COUNT(*) AS c FROM post_favorites WHERE post_id = ?')
    .bind(postId)
    .first<{ c: number }>()
  const favoriteCount = Number(countRow?.c ?? 0)
  await db
    .prepare('UPDATE posts SET favorite_count = ?, updated_at = ? WHERE id = ?')
    .bind(favoriteCount, new Date().toISOString().slice(0, 19).replace('T', ' '), postId)
    .run()
  return { favorited, favorite_count: favoriteCount }
}

// 评论列表：仅当帖子可见；评论按时间正序，仅 visible
export async function listPostComments(
  db: D1DatabaseLike,
  postId: number,
  viewerId: number | null,
): Promise<{ items: PostCommentItem[] } | null> {
  const post = await db
    .prepare("SELECT id FROM posts WHERE id = ? AND status = 'visible'")
    .bind(postId)
    .first<{ id: number }>()
  if (!post) return null

  const { results } = await db
    .prepare("SELECT c.id, c.content, c.created_at, u.id AS author_id, u.nickname AS nickname, u.avatar_url AS avatar_url FROM comments c JOIN users u ON u.id = c.author_id WHERE c.target_type = 'post' AND c.target_id = ? AND c.status = 'visible' ORDER BY c.created_at ASC, c.id ASC")
    .bind(postId)
    .all<{ id: number; content: string; created_at: string; author_id: number; nickname: string; avatar_url: string }>()

  return {
    items: results.map((row) => ({
      id: row.id,
      content: row.content,
      created_at: row.created_at,
      author: { id: row.author_id, nickname: row.nickname, avatar_url: row.avatar_url },
      is_mine: viewerId != null && row.author_id === viewerId,
    })),
  }
}

export async function createPostComment(
  db: D1DatabaseLike,
  postId: number,
  authorId: number,
  content: string,
): Promise<PostCommentItem | null> {
  const post = await db
    .prepare("SELECT id, author_id, title FROM posts WHERE id = ? AND status = 'visible'")
    .bind(postId)
    .first<{ id: number; author_id: number; title: string }>()
  if (!post) return null

  const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
  const created = await db
    .prepare("INSERT INTO comments (target_type, target_id, author_id, content, status, created_at, updated_at) VALUES ('post', ?, ?, ?, 'visible', ?, ?) RETURNING id")
    .bind(postId, authorId, content, now, now)
    .first<{ id: number }>()
  if (!created?.id) throw new Error('createPostComment failed')

  const countRow = await db
    .prepare("SELECT COUNT(*) AS c FROM comments WHERE target_type = 'post' AND target_id = ? AND status = 'visible'")
    .bind(postId)
    .first<{ c: number }>()
  await db
    .prepare('UPDATE posts SET comment_count = ?, updated_at = ? WHERE id = ?')
    .bind(Number(countRow?.c ?? 0), now, postId)
    .run()

  if (post.author_id !== authorId) {
    await createNotification(db, {
      userId: post.author_id,
      actorId: authorId,
      type: 'comment',
      title: '收到新评论',
      content: '你的帖子「' + post.title.slice(0, 40) + '」收到一条新评论',
      link: '/community/' + postId,
    })
  }

  const author = await db
    .prepare('SELECT id, nickname, avatar_url FROM users WHERE id = ?')
    .bind(authorId)
    .first<{ id: number; nickname: string; avatar_url: string }>()

  return {
    id: created.id,
    content,
    created_at: now,
    author: { id: authorId, nickname: author?.nickname ?? '', avatar_url: author?.avatar_url ?? '' },
    is_mine: true,
  }
}

export type DeleteCommentResult = 'ok' | 'not_found' | 'forbidden'

/** 删除前可读到的归属信息（阶段 8：评论正文与作者，供附件级联清理使用） */
export interface CommentDeleteTarget {
  id: number
  ownerId: number
  content: string
}

// 删除评论：仅评论作者本人或管理员；软删 status='deleted'，并回写帖子 comment_count
// 阶段 8：beforeDelete 在权限校验通过、记录删除之前调用（附件清理失败不影响删除）
export async function deletePostComment(
  db: D1DatabaseLike,
  commentId: number,
  userId: number,
  isAdmin: boolean,
  options: { beforeDelete?: (target: CommentDeleteTarget) => Promise<void> } = {},
): Promise<DeleteCommentResult> {
  const row = await db
    .prepare("SELECT id, target_type, target_id, author_id, content FROM comments WHERE id = ? AND status = 'visible'")
    .bind(commentId)
    .first<{ id: number; target_type: string; target_id: number; author_id: number; content: string }>()
  if (!row || row.target_type !== 'post') return 'not_found'
  if (row.author_id !== userId && !isAdmin) return 'forbidden'
  if (options.beforeDelete) await options.beforeDelete({ id: row.id, ownerId: row.author_id, content: row.content })

  const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
  await db
    .prepare("UPDATE comments SET status = 'deleted', updated_at = ? WHERE id = ?")
    .bind(now, commentId)
    .run()
  const countRow = await db
    .prepare("SELECT COUNT(*) AS c FROM comments WHERE target_type = 'post' AND target_id = ? AND status = 'visible'")
    .bind(row.target_id)
    .first<{ c: number }>()
  await db
    .prepare('UPDATE posts SET comment_count = ?, updated_at = ? WHERE id = ?')
    .bind(Number(countRow?.c ?? 0), now, row.target_id)
    .run()
  return 'ok'
}
