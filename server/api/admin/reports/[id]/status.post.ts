import { getDb } from '../../../../utils/db'
import { requireAdminOrOwner, readJsonBody } from '../../../../utils/auth'
import { badRequest, notFound, parseIdParam } from '../../../../utils/api'
import { setReportStatus } from '~/queries/f4'

// POST /api/admin/reports/:id/status —— 审核举报单（站长 + 管理员）
export default defineEventHandler(async (event) => {
  const admin = await requireAdminOrOwner(event)
  const id = parseIdParam(event)
  const body = await readJsonBody(event)
  if (body.status !== 'resolved' && body.status !== 'dismissed') badRequest('status 不合法')
  const ok = await setReportStatus(getDb(event), id, body.status, admin.id)
  if (!ok) notFound('待处理举报单不存在')
  return { data: { id, status: body.status } }
})
