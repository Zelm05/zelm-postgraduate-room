import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { listConversations } from '~/queries/messages'

// GET /api/conversations —— 会话列表（登录；仅自己为成员的会话）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const data = await listConversations(getDb(event), user.id)
  return { data }
})
