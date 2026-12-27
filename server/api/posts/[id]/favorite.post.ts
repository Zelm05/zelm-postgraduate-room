import { getDb } from '../../../utils/db'
import { requireUser } from '../../../utils/auth'
import { notFound, parseIdParam } from '../../../utils/api'
import { togglePostFavorite } from '~/queries/posts'

// POST /api/posts/:id/favorite —— 收藏切换（登录）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = parseIdParam(event)
  const result = await togglePostFavorite(getDb(event), id, user.id)
  if (!result) notFound('帖子不存在')
  return { data: result }
})
