import { getDb } from '../../../utils/db'
import { requireUser } from '../../../utils/auth'
import { conflict, forbidden, notFound, parseIdParam } from '../../../utils/api'
import { rejectFriendRequest } from '~/queries/friends'

// POST /api/friend-requests/:id/reject —— 拒绝好友申请（仅被申请人）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = parseIdParam(event)
  const result = await rejectFriendRequest(getDb(event), id, user.id)
  if (result === 'not_found') notFound('申请不存在')
  if (result === 'forbidden') forbidden('无权处理该申请')
  if (result === 'not_pending') conflict('该申请已处理')
  return { data: { ok: true } }
})
