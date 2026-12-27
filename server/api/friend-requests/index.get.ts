import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { badRequest, queryString } from '../../utils/api'
import { listFriendRequests } from '~/queries/friends'

// GET /api/friend-requests?status=pending|accepted|rejected|cancelled|all —— 好友申请（登录，仅自己相关）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const raw = queryString(event, 'status') || 'pending'
  const allowed = ['pending', 'accepted', 'rejected', 'cancelled', 'all'] as const
  if (!allowed.includes(raw as (typeof allowed)[number])) badRequest('status 不合法')
  const data = await listFriendRequests(getDb(event), user.id, { status: raw as (typeof allowed)[number] })
  return { data }
})
