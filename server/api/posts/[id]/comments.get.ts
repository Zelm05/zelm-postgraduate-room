import { getDb } from '../../../utils/db'
import { getCurrentUser } from '../../../utils/auth'
import { notFound, parseIdParam } from '../../../utils/api'
import { listPostComments } from '~/queries/posts'

// GET /api/posts/:id/comments —— 评论列表（仅 visible 评论）
export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const user = await getCurrentUser(event)
  const result = await listPostComments(getDb(event), id, user?.id ?? null)
  if (!result) notFound('帖子不存在')
  return { data: result }
})
