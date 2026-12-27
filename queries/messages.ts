import { isBlockedBetween } from './friends'
import type { D1DatabaseLike } from '~/types/content'

// v2 R5 私信查询：会话列表、建/取会话（pair_key 唯一）、增量拉消息、发消息
// 约束（DATABASE.md §7 / D-038）：登录用户可向任意活跃用户建会话，黑名单双向拦截（建会话与发消息均拦截）；
// 会话/消息仅成员可见；增量 after=lastMessageId，ORDER BY id ASC LIMIT 50

export interface ChatUser {
  id: number
  nickname: string
  avatar_url: string
}

export interface ConversationItem {
  id: number
  pair_key: string
  created_by: number
  last_message_id: number | null
  last_message_at: string | null
  created_at: string
  updated_at: string
  last_message: { id: number; body: string; sender_id: number; created_at: string } | null
  peer: ChatUser | null
  unread_count: number
  // v9 D-047：好友无会话时合成虚拟项（id=-peerId），选中后先建真实会话
  is_virtual: boolean
}

export interface MessageItem {
  id: number
  conversation_id: number
  sender_id: number
  body: string
  type: 'text' | 'system'
  created_at: string
  read_at: string | null
  is_mine: boolean
}

interface ConvRow {
  id: number
  pair_key: string
  created_by: number
  last_message_id: number | null
  last_message_at: string | null
  created_at: string
  updated_at: string
}

function nowSql(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ')
}

export function pairKey(a: number, b: number): string {
  return a < b ? a + ':' + b : b + ':' + a
}

async function peerOf(db: D1DatabaseLike, conversationId: number, userId: number): Promise<ChatUser | null> {
  const row = await db
    .prepare('SELECT u.id, u.nickname, u.avatar_url FROM conversation_members m JOIN users u ON u.id = m.user_id WHERE m.conversation_id = ? AND m.user_id <> ? LIMIT 1')
    .bind(conversationId, userId)
    .first<ChatUser>()
  return row ?? null
}

async function decorate(db: D1DatabaseLike, row: ConvRow, userId: number): Promise<ConversationItem> {
  const last = row.last_message_id
    ? await db
      .prepare('SELECT id, body, sender_id, created_at FROM messages WHERE id = ? AND deleted_at IS NULL')
      .bind(row.last_message_id)
      .first<{ id: number; body: string; sender_id: number; created_at: string }>()
    : null
  const member = await db
    .prepare('SELECT unread_count FROM conversation_members WHERE conversation_id = ? AND user_id = ?')
    .bind(row.id, userId)
    .first<{ unread_count: number }>()
  return {
    id: row.id,
    pair_key: row.pair_key,
    created_by: row.created_by,
    last_message_id: row.last_message_id,
    last_message_at: row.last_message_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
    last_message: last ?? null,
    peer: await peerOf(db, row.id, userId),
    unread_count: Number(member?.unread_count ?? 0),
    is_virtual: false,
  }
}

// 会话列表（v9 D-047 好友即会话）：真实会话 ∪ 好友并集；
// 好友尚无 pair_key 会话时合成虚拟项（id = -peerId、is_virtual=true）；
// 有消息的真实会话在前，无消息的排后，同档按最近时间倒序再按昵称。
export async function listConversations(db: D1DatabaseLike, userId: number): Promise<ConversationItem[]> {
  const { results } = await db
    .prepare(
      `SELECT c.id, c.pair_key, c.created_by, c.last_message_id, c.last_message_at, c.created_at, c.updated_at
       FROM conversations c
       JOIN conversation_members m ON m.conversation_id = c.id AND m.user_id = ?
       ORDER BY COALESCE(c.last_message_at, c.created_at) DESC, c.id DESC`,
    )
    .bind(userId)
    .all<ConvRow>()
  const items: ConversationItem[] = []
  for (const row of results) items.push(await decorate(db, row, userId))

  const seenPeers = new Set<number>()
  for (const item of items) if (item.peer) seenPeers.add(item.peer.id)

  const { results: friendRows } = await db
    .prepare(
      `SELECT u.id, u.nickname, u.avatar_url, f.created_at AS friends_since
       FROM friendships f
       JOIN users u ON u.id = CASE WHEN f.user_a_id = ? THEN f.user_b_id ELSE f.user_a_id END
       WHERE (f.user_a_id = ? OR f.user_b_id = ?) AND u.status = 'active'
       ORDER BY f.created_at DESC`,
    )
    .bind(userId, userId, userId)
    .all<{ id: number; nickname: string; avatar_url: string; friends_since: string }>()

  const now = nowSql()
  for (const friend of friendRows) {
    if (seenPeers.has(friend.id)) continue
    seenPeers.add(friend.id)
    const since = friend.friends_since || now
    items.push({
      id: -friend.id,
      pair_key: pairKey(userId, friend.id),
      created_by: userId,
      last_message_id: null,
      last_message_at: null,
      created_at: since,
      updated_at: since,
      last_message: null,
      peer: { id: friend.id, nickname: friend.nickname, avatar_url: friend.avatar_url },
      unread_count: 0,
      is_virtual: true,
    })
  }

  items.sort((a, b) => {
    const ta = a.last_message_at ? 0 : 1
    const tb = b.last_message_at ? 0 : 1
    if (ta !== tb) return ta - tb
    const da = a.last_message_at || a.created_at
    const db2 = b.last_message_at || b.created_at
    if (da !== db2) return da < db2 ? 1 : -1
    const na = a.peer?.nickname || ''
    const nb = b.peer?.nickname || ''
    if (na !== nb) return na.localeCompare(nb, 'zh-CN')
    return b.id - a.id
  })
  return items
}

export type GetOrCreateResult =
  | { ok: true; conversation: ConversationItem; created: boolean }
  | { ok: false; reason: 'self' | 'not_found' | 'blocked' }

// 建/取会话：pair_key 唯一；已存在直接返回（created=false）
export async function getOrCreateConversation(
  db: D1DatabaseLike,
  userId: number,
  peerUserId: number,
): Promise<GetOrCreateResult> {
  if (userId === peerUserId) return { ok: false, reason: 'self' }
  const peer = await db
    .prepare("SELECT id FROM users WHERE id = ? AND status = 'active'")
    .bind(peerUserId)
    .first<{ id: number }>()
  if (!peer) return { ok: false, reason: 'not_found' }
  if (await isBlockedBetween(db, userId, peerUserId)) return { ok: false, reason: 'blocked' }

  const key = pairKey(userId, peerUserId)
  const existing = await db
    .prepare('SELECT id, pair_key, created_by, last_message_id, last_message_at, created_at, updated_at FROM conversations WHERE pair_key = ? LIMIT 1')
    .bind(key)
    .first<ConvRow>()
  if (existing) {
    return { ok: true, conversation: await decorate(db, existing, userId), created: false }
  }

  const now = nowSql()
  const created = await db
    .prepare('INSERT INTO conversations (created_by, pair_key, created_at, updated_at) VALUES (?, ?, ?, ?) RETURNING id')
    .bind(userId, key, now, now)
    .first<{ id: number }>()
  if (!created?.id) throw new Error('createConversation failed')
  await db
    .prepare('INSERT OR IGNORE INTO conversation_members (conversation_id, user_id, joined_at) VALUES (?, ?, ?)')
    .bind(created.id, userId, now)
    .run()
  await db
    .prepare('INSERT OR IGNORE INTO conversation_members (conversation_id, user_id, joined_at) VALUES (?, ?, ?)')
    .bind(created.id, peerUserId, now)
    .run()
  const row = await db
    .prepare('SELECT id, pair_key, created_by, last_message_id, last_message_at, created_at, updated_at FROM conversations WHERE id = ?')
    .bind(created.id)
    .first<ConvRow>()
  if (!row) throw new Error('createConversation readback failed')
  return { ok: true, conversation: await decorate(db, row, userId), created: true }
}

export async function isConversationMember(db: D1DatabaseLike, conversationId: number, userId: number): Promise<boolean> {
  const row = await db
    .prepare('SELECT id FROM conversation_members WHERE conversation_id = ? AND user_id = ? LIMIT 1')
    .bind(conversationId, userId)
    .first<{ id: number }>()
  return Boolean(row)
}

export async function getConversationById(db: D1DatabaseLike, conversationId: number, userId: number): Promise<ConversationItem | null> {
  if (!(await isConversationMember(db, conversationId, userId))) return null
  const row = await db
    .prepare('SELECT id, pair_key, created_by, last_message_id, last_message_at, created_at, updated_at FROM conversations WHERE id = ?')
    .bind(conversationId)
    .first<ConvRow>()
  return row ? decorate(db, row, userId) : null
}

// 增量拉消息：after=0 表示从头拉最近 N 条；after>0 只返回 id > after（ORDER BY id ASC LIMIT 50）
export async function listMessages(
  db: D1DatabaseLike,
  conversationId: number,
  userId: number,
  after: number,
): Promise<{ items: MessageItem[]; hasMore: boolean } | null> {
  if (!(await isConversationMember(db, conversationId, userId))) return null
  const limit = 50
  let rows: Array<{ id: number; conversation_id: number; sender_id: number; body: string; type: 'text' | 'system'; created_at: string; read_at: string | null }>
  let hasMore = false

  if (after > 0) {
    const res = await db
      .prepare('SELECT id, conversation_id, sender_id, body, type, created_at, read_at FROM messages WHERE conversation_id = ? AND deleted_at IS NULL AND id > ? ORDER BY id ASC LIMIT ?')
      .bind(conversationId, after, limit + 1)
      .all<{ id: number; conversation_id: number; sender_id: number; body: string; type: 'text' | 'system'; created_at: string; read_at: string | null }>()
    rows = res.results
    hasMore = rows.length > limit
    if (hasMore) rows = rows.slice(0, limit)
  } else {
    const res = await db
      .prepare('SELECT id, conversation_id, sender_id, body, type, created_at, read_at FROM messages WHERE conversation_id = ? AND deleted_at IS NULL ORDER BY id DESC LIMIT ?')
      .bind(conversationId, limit + 1)
      .all<{ id: number; conversation_id: number; sender_id: number; body: string; type: 'text' | 'system'; created_at: string; read_at: string | null }>()
    hasMore = res.results.length > limit
    rows = res.results.slice(0, limit).reverse()
  }

  return {
    items: rows.map((row) => ({
      id: row.id,
      conversation_id: row.conversation_id,
      sender_id: row.sender_id,
      body: row.body,
      type: row.type,
      created_at: row.created_at,
      read_at: row.read_at,
      is_mine: row.sender_id === userId,
    })),
    hasMore,
  }
}

export type SendMessageResult =
  | { ok: true; message: MessageItem }
  | { ok: false; reason: 'not_found' | 'forbidden' | 'blocked' }

export async function sendMessage(
  db: D1DatabaseLike,
  conversationId: number,
  senderId: number,
  body: string,
): Promise<SendMessageResult> {
  const member = await db
    .prepare('SELECT id FROM conversation_members WHERE conversation_id = ? AND user_id = ? LIMIT 1')
    .bind(conversationId, senderId)
    .first<{ id: number }>()
  if (!member) {
    const exists = await db.prepare('SELECT id FROM conversations WHERE id = ?').bind(conversationId).first<{ id: number }>()
    return { ok: false, reason: exists ? 'forbidden' : 'not_found' }
  }
  // 黑名单双向拦截：任一方拉黑后，既有会话也不能继续发送
  const peer = await peerOf(db, conversationId, senderId)
  if (peer && (await isBlockedBetween(db, senderId, peer.id))) return { ok: false, reason: 'blocked' }
  const now = nowSql()
  const created = await db
    .prepare("INSERT INTO messages (conversation_id, sender_id, body, type, created_at) VALUES (?, ?, ?, 'text', ?) RETURNING id")
    .bind(conversationId, senderId, body, now)
    .first<{ id: number }>()
  if (!created?.id) throw new Error('sendMessage failed')

  await db
    .prepare('UPDATE conversations SET last_message_id = ?, last_message_at = ?, updated_at = ? WHERE id = ?')
    .bind(created.id, now, now, conversationId)
    .run()
  await db
    .prepare('UPDATE conversation_members SET unread_count = unread_count + 1, last_read_message_id = CASE WHEN user_id = ? THEN ? ELSE last_read_message_id END WHERE conversation_id = ? AND user_id <> ?')
    .bind(senderId, created.id, conversationId, senderId)
    .run()
  await db
    .prepare('UPDATE conversation_members SET last_read_message_id = ? WHERE conversation_id = ? AND user_id = ?')
    .bind(created.id, conversationId, senderId)
    .run()

  return {
    ok: true,
    message: {
      id: created.id,
      conversation_id: conversationId,
      sender_id: senderId,
      body,
      type: 'text',
      created_at: now,
      read_at: null,
      is_mine: true,
    },
  }
}

// 拉取消息时把对方的未读清零（只有本人查看会话时调用）
export async function markConversationRead(db: D1DatabaseLike, conversationId: number, userId: number, lastMessageId: number): Promise<void> {
  await db
    .prepare('UPDATE conversation_members SET unread_count = 0, last_read_message_id = MAX(last_read_message_id, ?) WHERE conversation_id = ? AND user_id = ?')
    .bind(lastMessageId, conversationId, userId)
    .run()
}
