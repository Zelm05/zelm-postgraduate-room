import { getDb } from '../../../utils/db'
import { readJsonBody, requireUser } from '../../../utils/auth'
import { badRequest, forbidden, notFound, parseIdParam } from '../../../utils/api'
import { setPostPinned } from '~/queries/posts'

// POST /api/posts/:id/pin —— 站长置顶 / 取消置顶（v6 D-044）：仅 role='owner'，body { pinned: 0 | 1 }
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  if (user.role !== 'owner') forbidden('只有站长可以置顶帖子')
  const id = parseIdParam(event)
  const body = await readJsonBody(event)
  const raw = body.pinned
  if (raw !== 0 && raw !== 1) badRequest('pinned 需为 0 或 1')
  const result = await setPostPinned(getDb(event), id, raw === 1)
  if (!result) notFound('帖子不存在')
  return { data: result }
})
