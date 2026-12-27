import { getDb } from '../../../utils/db'
import { getCurrentUser } from '../../../utils/auth'
import { notFound, parseIdParam } from '../../../utils/api'
import { getPostById } from '~/queries/posts'

// GET /api/posts/:id —— 帖子详情（仅 visible）
export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const user = await getCurrentUser(event)
  const post = await getPostById(getDb(event), id, user?.id ?? null)
  if (!post) notFound('帖子不存在')
  return { data: post }
})
