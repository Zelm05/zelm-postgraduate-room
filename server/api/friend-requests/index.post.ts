import { getDb } from '../../utils/db'
import { readJsonBody, requireUser } from '../../utils/auth'
import { badRequest, conflict, forbidden, notFound, optionalText } from '../../utils/api'
import { sendFriendRequest } from '~/queries/friends'

// POST /api/friend-requests —— 发送好友申请（登录）{ toUserId, message? }
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readJsonBody(event)
  const toUserId = Number(body.toUserId)
  if (!Number.isSafeInteger(toUserId) || toUserId < 1) badRequest('toUserId 不合法')
  const message = optionalText(body.message, '附言', 100)

  const result = await sendFriendRequest(getDb(event), user.id, toUserId, message)
  if (!result.ok) {
    if (result.reason === 'self') badRequest('不能添加自己为好友')
    if (result.reason === 'not_found') notFound('用户不存在')
    if (result.reason === 'blocked') forbidden('你们之间存在拉黑关系')
    if (result.reason === 'already_friends') conflict('已经是好友了')
    conflict('已有待处理的好友申请')
  }
  setResponseStatus(event, 201)
  return { data: result.request }
})
