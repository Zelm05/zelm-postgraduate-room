import { getDb } from '../../../utils/db'
import { requireUser } from '../../../utils/auth'
import { notFound, parseIdParam } from '../../../utils/api'
import { removeFriend } from '~/queries/friends'

// POST /api/friends/:id/remove —— 删除好友（登录；:id 为好友用户 id）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const friendId = parseIdParam(event)
  const result = await removeFriend(getDb(event), user.id, friendId)
  if (result === 'not_found') notFound('好友关系不存在')
  return { data: { ok: true } }
})
