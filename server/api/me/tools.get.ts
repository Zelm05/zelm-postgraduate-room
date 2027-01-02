import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { getUserTools } from '~/queries/f4'

// GET /api/me/tools —— 当前用户的工具云同步数据（登录）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  return { data: { items: await getUserTools(getDb(event), user.id) } }
})
