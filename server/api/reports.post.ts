import { getDb } from '../utils/db'
import { requireUser, readJsonBody } from '../utils/auth'
import { badRequest, notFound, requireText } from '../utils/api'
import { createReport } from '~/queries/f4'

// POST /api/reports —— 举报帖子或评论（登录）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readJsonBody(event)
  const targetType = body.targetType
  if (targetType !== 'post' && targetType !== 'comment') badRequest('targetType 不合法')
  const targetId = Number(body.targetId)
  if (!Number.isSafeInteger(targetId) || targetId < 1) badRequest('targetId 不合法')
  const reason = requireText(body.reason, '举报理由', 1, 500)
  const created = await createReport(getDb(event), targetType, targetId, user.id, reason)
  if (!created) notFound('举报对象不存在')
  return { data: { id: created.id } }
})
