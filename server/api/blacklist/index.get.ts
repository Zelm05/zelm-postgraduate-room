import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { listBlacklist } from '~/queries/friends'

// GET /api/blacklist —— 我的黑名单（登录）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const items = await listBlacklist(getDb(event), user.id)
  return { data: { items } }
})
