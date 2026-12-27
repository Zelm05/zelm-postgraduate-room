import { getResourceById } from '../../../queries'
import { getDb } from '../../utils/db'
import { getCurrentUser } from '../../utils/auth'
import { notFound, parseIdParam } from '../../utils/api'

// GET /api/resources/:id —— 公开可读；作者本人可读自己的全部；其余 404（D-037）
export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const user = await getCurrentUser(event)
  const item = await getResourceById(getDb(event), id, user?.id ?? null)
  if (!item) notFound('资料不存在')
  return item
})
