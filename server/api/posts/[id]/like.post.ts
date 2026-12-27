import { getDb } from '../../../utils/db'
import { requireUser } from '../../../utils/auth'
import { notFound, parseIdParam } from '../../../utils/api'
import { togglePostLike } from '~/queries/posts'

// POST /api/posts/:id/like —— 点赞切换（登录）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = parseIdParam(event)
  const result = await togglePostLike(getDb(event), id, user.id)
  if (!result) notFound('帖子不存在')
  return { data: result }
})
