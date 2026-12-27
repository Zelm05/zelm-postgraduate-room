import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { listFriendRecommendations, listFriends } from '~/queries/friends'

// GET /api/friends —— 好友列表 + 推荐（登录）；?recommendations=1 只看推荐
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const db = getDb(event)
  const q = getQuery(event)
  if (String(q.recommendations ?? '') === '1') {
    return { data: { recommendations: await listFriendRecommendations(db, user.id) } }
  }
  const [friends, recommendations] = await Promise.all([
    listFriends(db, user.id),
    listFriendRecommendations(db, user.id),
  ])
  return { data: { friends, recommendations } }
})
