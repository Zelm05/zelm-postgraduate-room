import { getDb } from '../../utils/db'
import { readJsonBody, requireUser } from '../../utils/auth'
import { badRequest, forbidden, notFound } from '../../utils/api'
import { getOrCreateConversation } from '~/queries/messages'

// POST /api/conversations —— 建/取会话（登录用户可建，黑名单双向拦截）{ peerUserId }
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readJsonBody(event)
  const raw = body.peerUserId ?? body.targetUserId
  const peerUserId = Number(raw)
  if (!Number.isSafeInteger(peerUserId) || peerUserId < 1) badRequest('peerUserId 不合法')

  const result = await getOrCreateConversation(getDb(event), user.id, peerUserId)
  if (!result.ok) {
    if (result.reason === 'self') badRequest('不能和自己建会话')
    if (result.reason === 'not_found') notFound('用户不存在')
    forbidden('你们之间存在拉黑关系')
  }
  if (result.created) setResponseStatus(event, 201)
  return { data: result.conversation }
})
