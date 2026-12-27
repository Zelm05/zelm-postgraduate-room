import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { listBadgesWithState } from '~/queries/profiles'

// GET /api/me/badges —— 勋章墙（登录）：9 枚勋章全部列出 + 本人是否获得与获得时间
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const items = await listBadgesWithState(getDb(event), user.id)
  return { data: { items } }
})
