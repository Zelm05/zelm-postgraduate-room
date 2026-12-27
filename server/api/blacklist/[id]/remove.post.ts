import { getDb } from '../../../utils/db'
import { requireUser } from '../../../utils/auth'
import { notFound, parseIdParam } from '../../../utils/api'
import { removeBlacklist } from '~/queries/friends'

// POST /api/blacklist/:id/remove —— 解除拉黑（登录；只能操作自己的黑名单记录）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = parseIdParam(event)
  const result = await removeBlacklist(getDb(event), user.id, id)
  if (result !== 'ok') notFound('黑名单记录不存在')
  return { data: { ok: true } }
})
