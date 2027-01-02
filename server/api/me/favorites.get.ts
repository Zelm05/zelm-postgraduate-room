import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { queryInt } from '../../utils/api'
import { listMyFavorites } from '~/queries/f4'

// GET /api/me/favorites?page=&pageSize= —— 我的帖子收藏列表（登录）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const page = queryInt(event, 'page', 1, 1, 100000)
  const pageSize = queryInt(event, 'pageSize', 12, 1, 50)
  return { data: await listMyFavorites(getDb(event), user.id, page, pageSize) }
})
