import type { D1DatabaseLike } from '~/types/content'

// v5 D-043：聊天页「搜索昵称 -> 加好友」只读查询。
// 只返回公开字段（id/nickname/avatar_url/signature），排除自己与双向黑名单；
// 同时给出 relation（friend / pending / none）供前端显示「已是好友 / 已申请 / 加好友」。
export interface UserSearchItem {
  id: number
  nickname: string
  avatar_url: string
  signature: string
  relation: 'friend' | 'pending' | 'none'
}

interface UserSearchRow {
  id: number
  nickname: string
  avatar_url: string
  signature: string
}

const SEARCH_LIMIT = 10

function likePattern(query: string): string {
  return '%' + query.replace(/[\\%_]/g, (ch) => '\\' + ch) + '%'
}

export async function searchUsersForFriend(db: D1DatabaseLike, viewerId: number, query: string): Promise<UserSearchItem[]> {
  const q = query.trim()
  if (!q) return []
  const { results } = await db
    .prepare(
      `SELECT u.id, u.nickname, u.avatar_url, u.signature
       FROM users u
       WHERE u.status = 'active'
         AND u.id <> ?
         AND u.nickname LIKE ? ESCAPE '\\'
         AND NOT EXISTS (
           SELECT 1 FROM banned_users b
           WHERE (b.user_id = ? AND b.target_user_id = u.id) OR (b.user_id = u.id AND b.target_user_id = ?)
         )
       ORDER BY CASE WHEN u.id = 1 THEN 0 ELSE 1 END, u.nickname ASC, u.id ASC
       LIMIT ?`,
    )
    .bind(viewerId, likePattern(q), viewerId, viewerId, SEARCH_LIMIT)
    .all<UserSearchRow>()

  if (!results.length) return []

  const ids = results.map((r) => r.id)
  const placeholders = ids.map(() => '?').join(',')

  const [friendRows, pendingRows] = await Promise.all([
    db
      .prepare(`SELECT CASE WHEN user_a_id = ? THEN user_b_id ELSE user_a_id END AS uid FROM friendships WHERE user_a_id = ? OR user_b_id = ?`)
      .bind(viewerId, viewerId, viewerId)
      .all<{ uid: number }>(),
    db
      .prepare(`SELECT CASE WHEN from_user_id = ? THEN to_user_id ELSE from_user_id END AS uid FROM friend_requests WHERE status = 'pending' AND (from_user_id = ? OR to_user_id = ?)`)
      .bind(viewerId, viewerId, viewerId)
      .all<{ uid: number }>(),
  ])
  const friendIds = new Set(friendRows.results.map((r) => Number(r.uid)))
  const pendingIds = new Set(pendingRows.results.map((r) => Number(r.uid)))
  void placeholders

  return results.map((row) => ({
    id: row.id,
    nickname: row.nickname,
    avatar_url: row.avatar_url,
    signature: row.signature,
    relation: friendIds.has(row.id) ? 'friend' : pendingIds.has(row.id) ? 'pending' : 'none',
  }))
}
