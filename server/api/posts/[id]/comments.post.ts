import { getDb } from '../../../utils/db'
import { readJsonBody, requireUser } from '../../../utils/auth'
import { notFound, parseIdParam, requireText } from '../../../utils/api'
import { createPostComment } from '~/queries/posts'

// POST /api/posts/:id/comments —— 发表评论（登录）{ content }
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = parseIdParam(event)
  const body = await readJsonBody(event)
  const content = requireText(body.content, '评论内容', 1, 1000)
  const comment = await createPostComment(getDb(event), id, user.id, content)
  if (!comment) notFound('帖子不存在')
  setResponseStatus(event, 201)
  return { data: comment }
})
