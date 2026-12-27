import { createNotification } from './notifications'
import type { D1DatabaseLike } from '~/types/content'

// v2 R5 好友查询：好友列表、申请列表、发申请、接受/拒绝、删除好友、推荐
// 约束（DATABASE.md §6）：好友表 user_a_id < user_b_id；同一对用户不重复 pending；黑名单双向检查

export interface FriendUser {
  id: number
  nickname: string
  avatar_url: string
  target_school: string
  target_major: string
  signature: string
}

export interface FriendItem {
  friendship_id: number
  user: FriendUser
  created_at: string
}

export interface FriendRequestItem {
  id: number
  message: string
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled'
  created_at: string
  updated_at: string
  from_user: FriendUser
  to_user: FriendUser
  direction: 'incoming' | 'outgoing'
}

interface UserLiteRow {
  id: number
  nickname: string
  avatar_url: string
  target_school: string
  target_major: string
  signature: string
}

function nowSql(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ')
}

function pair(a: number, b: number): [number, number] {
  return a < b ? [a, b] : [b, a]
}

export async function isBlockedBetween(db: D1DatabaseLike, a: number, b: number): Promise<boolean> {
  const row = await db
    .prepare('SELECT id FROM banned_users WHERE (user_id = ? AND target_user_id = ?) OR (user_id = ? AND target_user_id = ?) LIMIT 1')
    .bind(a, b, b, a)
    .first<{ id: number }>()
  return Boolean(row)
}

export async function areFriends(db: D1DatabaseLike, a: number, b: number): Promise<boolean> {
  if (a === b) return false
  const [lo, hi] = pair(a, b)
  const row = await db
    .prepare('SELECT id FROM friendships WHERE user_a_id = ? AND user_b_id = ? LIMIT 1')
    .bind(lo, hi)
    .first<{ id: number }>()
  return Boolean(row)
}

export async function listFriends(db: D1DatabaseLike, userId: number): Promise<FriendItem[]> {
  const { results } = await db
    .prepare(
      `SELECT f.id AS friendship_id, f.created_at, u.id, u.nickname, u.avatar_url, u.target_school, u.target_major, u.signature
       FROM friendships f
       JOIN users u ON u.id = CASE WHEN f.user_a_id = ? THEN f.user_b_id ELSE f.user_a_id END
       WHERE (f.user_a_id = ? OR f.user_b_id = ?) AND u.status = 'active'
       ORDER BY f.created_at DESC, f.id DESC`,
    )
    .bind(userId, userId, userId)
    .all<{ friendship_id: number; created_at: string } & UserLiteRow>()
  return results.map((row) => ({
    friendship_id: row.friendship_id,
    created_at: row.created_at,
    user: {
      id: row.id,
      nickname: row.nickname,
      avatar_url: row.avatar_url,
      target_school: row.target_school,
      target_major: row.target_major,
      signature: row.signature,
    },
  }))
}

// 申请列表：发给我的（incoming）+ 我发出的（outgoing），默认只看 pending
export async function listFriendRequests(
  db: D1DatabaseLike,
  userId: number,
  opts: { status?: 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'all' } = {},
): Promise<{ incoming: FriendRequestItem[]; outgoing: FriendRequestItem[] }> {
  const status = opts.status ?? 'pending'
  const statusSql = status === 'all' ? '' : ' AND r.status = ?'
  const sql = `SELECT r.id, r.from_user_id, r.to_user_id, r.message, r.status, r.created_at, r.updated_at,
              fu.nickname AS from_nickname, fu.avatar_url AS from_avatar, fu.target_school AS from_school, fu.target_major AS from_major, fu.signature AS from_signature,
              tu.nickname AS to_nickname, tu.avatar_url AS to_avatar, tu.target_school AS to_school, tu.target_major AS to_major, tu.signature AS to_signature
       FROM friend_requests r
       JOIN users fu ON fu.id = r.from_user_id
       JOIN users tu ON tu.id = r.to_user_id
       WHERE (r.to_user_id = ? OR r.from_user_id = ?)${statusSql} ORDER BY r.created_at DESC, r.id DESC`
  const stmt = db.prepare(sql)
  const { results } = await (status === 'all' ? stmt.bind(userId, userId) : stmt.bind(userId, userId, status)).all<Record<string, unknown>>()

  const items: FriendRequestItem[] = results.map((raw) => {
    const row = raw as {
      id: number; from_user_id: number; to_user_id: number; message: string; status: FriendRequestItem['status']; created_at: string; updated_at: string
      from_nickname: string; from_avatar: string; from_school: string; from_major: string; from_signature: string
      to_nickname: string; to_avatar: string; to_school: string; to_major: string; to_signature: string
    }
    return {
      id: row.id,
      message: row.message,
      status: row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
      direction: row.to_user_id === userId ? 'incoming' : 'outgoing',
      from_user: { id: row.from_user_id, nickname: row.from_nickname, avatar_url: row.from_avatar, target_school: row.from_school, target_major: row.from_major, signature: row.from_signature },
      to_user: { id: row.to_user_id, nickname: row.to_nickname, avatar_url: row.to_avatar, target_school: row.to_school, target_major: row.to_major, signature: row.to_signature },
    }
  })
  return {
    incoming: items.filter((i) => i.direction === 'incoming'),
    outgoing: items.filter((i) => i.direction === 'outgoing'),
  }
}

export type FriendRequestResult =
  | { ok: true; request: FriendRequestItem }
  | { ok: false; reason: 'self' | 'not_found' | 'blocked' | 'already_friends' | 'pending_exists' }

export async function sendFriendRequest(
  db: D1DatabaseLike,
  fromUserId: number,
  toUserId: number,
  message: string,
): Promise<FriendRequestResult> {
  if (fromUserId === toUserId) return { ok: false, reason: 'self' }
  const target = await db
    .prepare("SELECT id, nickname FROM users WHERE id = ? AND status = 'active'")
    .bind(toUserId)
    .first<{ id: number; nickname: string }>()
  if (!target) return { ok: false, reason: 'not_found' }
  if (await isBlockedBetween(db, fromUserId, toUserId)) return { ok: false, reason: 'blocked' }
  if (await areFriends(db, fromUserId, toUserId)) return { ok: false, reason: 'already_friends' }

  const pending = await db
    .prepare("SELECT id FROM friend_requests WHERE status = 'pending' AND ((from_user_id = ? AND to_user_id = ?) OR (from_user_id = ? AND to_user_id = ?)) LIMIT 1")
    .bind(fromUserId, toUserId, toUserId, fromUserId)
    .first<{ id: number }>()
  if (pending) return { ok: false, reason: 'pending_exists' }

  const now = nowSql()
  const created = await db
    .prepare("INSERT INTO friend_requests (from_user_id, to_user_id, message, status, created_at, updated_at) VALUES (?, ?, ?, 'pending', ?, ?) RETURNING id")
    .bind(fromUserId, toUserId, message, now, now)
    .first<{ id: number }>()
  if (!created?.id) throw new Error('sendFriendRequest failed')

  await createNotification(db, {
    userId: toUserId,
    actorId: fromUserId,
    type: 'friend_request',
    title: '新的好友申请',
    content: '有人想加你为好友',
    link: '/community',
  })

  const req = await getFriendRequestById(db, created.id, fromUserId)
  if (!req) throw new Error('sendFriendRequest readback failed')
  return { ok: true, request: req }
}

async function getFriendRequestById(db: D1DatabaseLike, id: number, viewerId: number): Promise<FriendRequestItem | null> {
  const { incoming, outgoing } = await listFriendRequests(db, viewerId, { status: 'all' })
  return [...incoming, ...outgoing].find((r) => r.id === id) ?? null
}

export type FriendRequestAction = 'ok' | 'not_found' | 'forbidden' | 'not_pending'

export async function acceptFriendRequest(
  db: D1DatabaseLike,
  requestId: number,
  userId: number,
): Promise<{ result: FriendRequestAction; fromUserId?: number }> {
  const row = await db
    .prepare('SELECT id, from_user_id, to_user_id, status FROM friend_requests WHERE id = ?')
    .bind(requestId)
    .first<{ id: number; from_user_id: number; to_user_id: number; status: string }>()
  if (!row) return { result: 'not_found' }
  if (row.to_user_id !== userId) return { result: 'forbidden' }
  if (row.status !== 'pending') return { result: 'not_pending' }

  const now = nowSql()
  const [lo, hi] = pair(row.from_user_id, row.to_user_id)
  await db
    .prepare("UPDATE friend_requests SET status = 'accepted', updated_at = ? WHERE id = ?")
    .bind(now, requestId)
    .run()
  await db
    .prepare('INSERT OR IGNORE INTO friendships (user_a_id, user_b_id, created_at) VALUES (?, ?, ?)')
    .bind(lo, hi, now)
    .run()
  await createNotification(db, {
    userId: row.from_user_id,
    actorId: row.to_user_id,
    type: 'friend_accepted',
    title: '好友申请已通过',
    content: '你们已经成为好友',
    link: '/chat',
  })
  return { result: 'ok', fromUserId: row.from_user_id }
}

export async function rejectFriendRequest(
  db: D1DatabaseLike,
  requestId: number,
  userId: number,
): Promise<FriendRequestAction> {
  const row = await db
    .prepare('SELECT id, to_user_id, status FROM friend_requests WHERE id = ?')
    .bind(requestId)
    .first<{ id: number; to_user_id: number; status: string }>()
  if (!row) return 'not_found'
  if (row.to_user_id !== userId) return 'forbidden'
  if (row.status !== 'pending') return 'not_pending'
  await db
    .prepare("UPDATE friend_requests SET status = 'rejected', updated_at = ? WHERE id = ?")
    .bind(nowSql(), requestId)
    .run()
  return 'ok'
}

export async function removeFriend(db: D1DatabaseLike, userId: number, friendUserId: number): Promise<'ok' | 'not_found'> {
  const [lo, hi] = pair(userId, friendUserId)
  const result = await db
    .prepare('DELETE FROM friendships WHERE user_a_id = ? AND user_b_id = ?')
    .bind(lo, hi)
    .run()
  return (result.meta?.changes ?? 0) > 0 ? 'ok' : 'not_found'
}

// 推荐：未成为好友、无 pending 申请、非黑名单的活跃用户；同校/同专业优先
export async function listFriendRecommendations(db: D1DatabaseLike, userId: number, limit = 10): Promise<FriendUser[]> {
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 10, 1), 30)
  const { results } = await db
    .prepare(
      `SELECT u.id, u.nickname, u.avatar_url, u.target_school, u.target_major, u.signature
       FROM users u
       WHERE u.id <> ? AND u.status = 'active'
         AND NOT EXISTS (SELECT 1 FROM friendships f WHERE (f.user_a_id = ? AND f.user_b_id = u.id) OR (f.user_b_id = ? AND f.user_a_id = u.id))
         AND NOT EXISTS (SELECT 1 FROM friend_requests r WHERE r.status = 'pending' AND ((r.from_user_id = ? AND r.to_user_id = u.id) OR (r.from_user_id = u.id AND r.to_user_id = ?)))
         AND NOT EXISTS (SELECT 1 FROM banned_users b WHERE (b.user_id = ? AND b.target_user_id = u.id) OR (b.user_id = u.id AND b.target_user_id = ?))
       ORDER BY (u.target_school <> '' AND u.target_school = (SELECT target_school FROM users WHERE id = ?)) DESC,
                (u.target_major <> '' AND u.target_major = (SELECT target_major FROM users WHERE id = ?)) DESC,
                u.id ASC
       LIMIT ?`,
    )
    .bind(userId, userId, userId, userId, userId, userId, userId, userId, userId, safeLimit)
    .all<UserLiteRow>()
  return results
}

// ── 黑名单（v2 R8 / D-032）：列表 / 拉黑（同时解除好友关系）/ 解除拉黑 ──────────────────────────

export interface BlacklistRecord {
  id: number
  target: FriendUser
  reason: string
  created_at: string
}

interface BlacklistRow extends UserLiteRow {
  blacklist_id: number
  reason: string
  created_at: string
}

const BLACKLIST_SELECT = `SELECT b.id AS blacklist_id, b.reason, b.created_at,
         u.id, u.nickname, u.avatar_url, u.target_school, u.target_major, u.signature
  FROM banned_users b
  JOIN users u ON u.id = b.target_user_id`

function toBlacklistRecord(row: BlacklistRow): BlacklistRecord {
  return {
    id: row.blacklist_id,
    reason: row.reason,
    created_at: row.created_at,
    target: {
      id: row.id,
      nickname: row.nickname,
      avatar_url: row.avatar_url,
      target_school: row.target_school,
      target_major: row.target_major,
      signature: row.signature,
    },
  }
}

export async function listBlacklist(db: D1DatabaseLike, userId: number): Promise<BlacklistRecord[]> {
  const { results } = await db
    .prepare(BLACKLIST_SELECT + ' WHERE b.user_id = ? ORDER BY b.created_at DESC, b.id DESC')
    .bind(userId)
    .all<BlacklistRow>()
  return results.map(toBlacklistRecord)
}

export type AddBlacklistResult =
  | { ok: true; item: BlacklistRecord }
  | { ok: false; reason: 'self' | 'not_found' | 'exists' }

// 拉黑：不能拉黑自己；目标必须为活跃用户；同一对关系不重复；同时解除双方好友关系
export async function addBlacklist(
  db: D1DatabaseLike,
  userId: number,
  targetUserId: number,
  reason: string,
): Promise<AddBlacklistResult> {
  if (userId === targetUserId) return { ok: false, reason: 'self' }
  const target = await db
    .prepare("SELECT id FROM users WHERE id = ? AND status = 'active'")
    .bind(targetUserId)
    .first<{ id: number }>()
  if (!target) return { ok: false, reason: 'not_found' }
  const existing = await db
    .prepare('SELECT id FROM banned_users WHERE user_id = ? AND target_user_id = ? LIMIT 1')
    .bind(userId, targetUserId)
    .first<{ id: number }>()
  if (existing) return { ok: false, reason: 'exists' }

  const created = await db
    .prepare('INSERT INTO banned_users (user_id, target_user_id, reason, created_at, expires_at) VALUES (?, ?, ?, ?, NULL) RETURNING id')
    .bind(userId, targetUserId, reason, nowSql())
    .first<{ id: number }>()
  if (!created?.id) throw new Error('addBlacklist failed')

  const [lo, hi] = pair(userId, targetUserId)
  await db.prepare('DELETE FROM friendships WHERE user_a_id = ? AND user_b_id = ?').bind(lo, hi).run()

  const row = await db
    .prepare(BLACKLIST_SELECT + ' WHERE b.user_id = ? AND b.id = ?')
    .bind(userId, created.id)
    .first<BlacklistRow>()
  if (!row) throw new Error('addBlacklist readback failed')
  return { ok: true, item: toBlacklistRecord(row) }
}

export async function removeBlacklist(db: D1DatabaseLike, userId: number, blacklistId: number): Promise<'ok' | 'not_found'> {
  const result = await db
    .prepare('DELETE FROM banned_users WHERE id = ? AND user_id = ?')
    .bind(blacklistId, userId)
    .run()
  return (result.meta?.changes ?? 0) > 0 ? 'ok' : 'not_found'
}
