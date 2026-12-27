import { getDb } from '../../utils/db'
import { readJsonBody, requireUser } from '../../utils/auth'
import { badRequest, conflict, notFound, optionalText } from '../../utils/api'
import { addBlacklist } from '~/queries/friends'

// POST /api/blacklist —— 拉黑用户（登录）{ targetUserId, reason? }；拉黑同时解除双方好友关系
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readJsonBody(event)
  const targetUserId = Number(body.targetUserId)
  if (!Number.isSafeInteger(targetUserId) || targetUserId < 1) badRequest('targetUserId 不合法')
  const reason = optionalText(body.reason, '拉黑原因', 100)

  const result = await addBlacklist(getDb(event), user.id, targetUserId, reason)
  if (!result.ok) {
    if (result.reason === 'self') badRequest('不能拉黑自己')
    if (result.reason === 'not_found') notFound('用户不存在')
    conflict('已经在黑名单中')
  }
  setResponseStatus(event, 201)
  return { data: result.item }
})
