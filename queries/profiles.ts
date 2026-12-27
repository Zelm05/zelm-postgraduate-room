import type { BadgeItem, D1DatabaseLike, PublicUserProfile, UserPrivacy, UserStats } from '~/types/content'

// v2 R8 个人主页 / 设置 / 勋章查询：公开名片白名单投影、学习数据聚合、资料更新、勋章状态
// 公开名片在 SELECT 阶段就不选 email / password_* / last_login_at，敏感字段不进入任何响应

interface PublicProfileRow {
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

// 与 server/utils/auth.ts 的 UserRow 同形（更新资料后交给 toPublicUser 投影）
export interface ProfileUserRow {
  id: number
  email: string
  password_hash: string
  password_salt: string
  password_iter: number
  nickname: string
  avatar_url: string
  bio: string
  signature: string
  target_school: string
  target_major: string
  role: 'owner' | 'admin' | 'user'
  status: 'active' | 'banned' | 'deleted'
  created_at: string
  updated_at: string
  last_login_at: string | null
}

export interface UpdateProfileInput {
  nickname: string
  avatar_url: string
  bio: string
  signature: string
  target_school: string
  target_major: string
}

// 学习数据：发帖数 / 好友数 / 勋章数按 userId 聚合（v5 D-043 移除打卡维度）
export async function getUserStats(db: D1DatabaseLike, userId: number): Promise<UserStats> {
  const row = await db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM posts WHERE author_id = ? AND status = 'visible') AS post_count,
         (SELECT COUNT(*) FROM friendships WHERE user_a_id = ? OR user_b_id = ?) AS friend_count,
         (SELECT COUNT(*) FROM user_badges WHERE user_id = ?) AS badge_count`,
    )
    .bind(userId, userId, userId, userId)
    .first<{ post_count: number; friend_count: number; badge_count: number }>()
  return {
    post_count: Number(row?.post_count ?? 0),
    friend_count: Number(row?.friend_count ?? 0),
    badge_count: Number(row?.badge_count ?? 0),
  }
}

export async function getPublicProfile(db: D1DatabaseLike, userId: number): Promise<PublicUserProfile | null> {
  const row = await db
    .prepare("SELECT id, nickname, avatar_url, bio, signature, target_school, target_major, created_at, show_profile, show_diaries, show_resources, show_works FROM users WHERE id = ? AND status = 'active'")
    .bind(userId)
    .first<PublicProfileRow>()
  if (!row) return null
  const stats = await getUserStats(db, userId)
  const privacy: UserPrivacy = {
    show_profile: row.show_profile !== 0,
    show_diaries: row.show_diaries !== 0,
    show_resources: row.show_resources !== 0,
    show_works: row.show_works !== 0,
  }
  return {
    id: row.id,
    nickname: row.nickname,
    avatar_url: row.avatar_url,
    bio: privacy.show_profile ? row.bio : '',
    signature: privacy.show_profile ? row.signature : '',
    target_school: privacy.show_profile ? row.target_school : '',
    target_major: privacy.show_profile ? row.target_major : '',
    created_at: row.created_at,
    stats,
    privacy,
  }
}

// v9 D-047 隐私四开关（users 四列，DEFAULT 1）
export async function updateUserPrivacy(db: D1DatabaseLike, userId: number, privacy: UserPrivacy): Promise<UserPrivacy | null> {
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
  const result = await db
    .prepare('UPDATE users SET show_profile = ?, show_diaries = ?, show_resources = ?, show_works = ?, updated_at = ? WHERE id = ?')
    .bind(privacy.show_profile ? 1 : 0, privacy.show_diaries ? 1 : 0, privacy.show_resources ? 1 : 0, privacy.show_works ? 1 : 0, now, userId)
    .run()
  if ((result.meta?.changes ?? 0) === 0) return null
  return privacy
}

export async function listBadgesWithState(db: D1DatabaseLike, userId: number): Promise<BadgeItem[]> {
  const { results } = await db
    .prepare(
      `SELECT b.id, b.code, b.name, b.description, b.icon, b.condition_type, b.condition_value, b.sort_order, ub.awarded_at AS awarded_at
       FROM badges b
       LEFT JOIN user_badges ub ON ub.badge_id = b.id AND ub.user_id = ?
       ORDER BY b.sort_order ASC, b.id ASC`,
    )
    .bind(userId)
    .all<{
      id: number
      code: string
      name: string
      description: string
      icon: string
      condition_type: BadgeItem['condition_type']
      condition_value: number
      sort_order: number
      awarded_at: string | null
    }>()
  return results.map((row) => ({ ...row, earned: row.awarded_at != null, awarded_at: row.awarded_at ?? null }))
}

export async function updateUserProfile(db: D1DatabaseLike, userId: number, input: UpdateProfileInput): Promise<ProfileUserRow | null> {
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
  const result = await db
    .prepare('UPDATE users SET nickname = ?, avatar_url = ?, bio = ?, signature = ?, target_school = ?, target_major = ?, updated_at = ? WHERE id = ?')
    .bind(input.nickname, input.avatar_url, input.bio, input.signature, input.target_school, input.target_major, now, userId)
    .run()
  if ((result.meta?.changes ?? 0) === 0) return null
  return await db.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first<ProfileUserRow>()
}
