import type { D1DatabaseLike } from '~/types/content'

// v2 R5 通知查询（notifications 表）：列表（仅本人 + 按类型筛选）、标记已读 / 全部已读、写入辅助

export type NotificationType = 'friend_request' | 'friend_accepted' | 'comment' | 'like' | 'favorite' | 'system' | 'admin'

export const NOTIFICATION_TYPES: NotificationType[] = [
  'friend_request', 'friend_accepted', 'comment', 'like', 'favorite', 'system', 'admin',
]

export interface NotificationActor {
  id: number
  nickname: string
  avatar_url: string
}

export interface NotificationItem {
  id: number
  type: NotificationType
  title: string
  content: string
  link: string
  is_read: boolean
  created_at: string
  actor: NotificationActor | null
}

interface NotificationRow {
  id: number
  type: NotificationType
  title: string
  content: string
  link: string
  is_read: number
  created_at: string
  actor_id: number | null
  actor_nickname: string | null
  actor_avatar: string | null
}

export interface CreateNotificationInput {
  userId: number
  actorId?: number | null
  type: NotificationType
  title: string
  content?: string
  link?: string
}

// 内部写辅助：由各业务查询在状态变化时调用（不直接暴露为 API）
export async function createNotification(db: D1DatabaseLike, input: CreateNotificationInput): Promise<void> {
  await db
    .prepare('INSERT INTO notifications (user_id, actor_id, type, title, content, link, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)')
    .bind(input.userId, input.actorId ?? null, input.type, input.title, input.content ?? '', input.link ?? '', new Date().toISOString().slice(0, 19).replace('T', ' '))
    .run()
}

export async function listNotifications(
  db: D1DatabaseLike,
  userId: number,
  opts: { types?: NotificationType[]; limit?: number } = {},
): Promise<{ items: NotificationItem[]; unreadCount: number }> {
  const limit = Math.min(Math.max(Math.trunc(opts.limit ?? 50) || 50, 1), 100)
  let sql = "SELECT n.id, n.type, n.title, n.content, n.link, n.is_read, n.created_at, n.actor_id, u.nickname AS actor_nickname, u.avatar_url AS actor_avatar FROM notifications n LEFT JOIN users u ON u.id = n.actor_id WHERE n.user_id = ?"
  const binds: unknown[] = [userId]
  const types = (opts.types ?? []).filter((t) => NOTIFICATION_TYPES.includes(t))
  if (types.length) {
    sql += " AND n.type IN (" + types.map(() => '?').join(', ') + ')'
    binds.push(...types)
  }
  sql += ' ORDER BY n.created_at DESC, n.id DESC LIMIT ?'
  binds.push(limit)

  const { results } = await db.prepare(sql).bind(...binds).all<NotificationRow>()
  const unreadCount = await countUnreadNotifications(db, userId)

  const items: NotificationItem[] = results.map((row) => ({
    id: row.id,
    type: row.type,
    title: row.title,
    content: row.content,
    link: row.link,
    is_read: row.is_read === 1,
    created_at: row.created_at,
    actor: row.actor_id != null
      ? { id: row.actor_id, nickname: row.actor_nickname ?? '', avatar_url: row.actor_avatar ?? '' }
      : null,
  }))

  return { items, unreadCount }
}

// 阶段 7（m15398）：未读数唯一统计入口——通知列表、未读数接口、已读回执统一复用本函数
export async function countUnreadNotifications(db: D1DatabaseLike, userId: number): Promise<number> {
  const row = await db
    .prepare('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = 0')
    .bind(userId)
    .first<{ c: number }>()
  return Number(row?.c ?? 0)
}

export async function markNotificationRead(db: D1DatabaseLike, id: number, userId: number): Promise<boolean> {
  const result = await db
    .prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?')
    .bind(id, userId)
    .run()
  return (result.meta?.changes ?? 0) > 0
}

export async function markAllNotificationsRead(db: D1DatabaseLike, userId: number): Promise<number> {
  const result = await db
    .prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0')
    .bind(userId)
    .run()
  return result.meta?.changes ?? 0
}
