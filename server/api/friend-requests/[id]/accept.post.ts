import { getDb } from '../../../utils/db'
import { requireUser } from '../../../utils/auth'
import { conflict, forbidden, notFound, parseIdParam } from '../../../utils/api'
import { acceptFriendRequest } from '~/queries/friends'

// POST /api/friend-requests/:id/accept —— 接受好友申请（仅被申请人）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = parseIdParam(event)
  const result = await acceptFriendRequest(getDb(event), id, user.id)
  if (result.result === 'not_found') notFound('申请不存在')
  if (result.result === 'forbidden') forbidden('无权处理该申请')
  if (result.result === 'not_pending') conflict('该申请已处理')
  return { data: { ok: true } }
})
