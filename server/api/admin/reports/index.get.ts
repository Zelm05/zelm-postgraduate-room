import { getDb } from '../../../utils/db'
import { requireAdminOrOwner } from '../../../utils/auth'
import { queryInt, queryString } from '../../../utils/api'
import { listReports, type ReportStatus } from '~/queries/f4'

// GET /api/admin/reports?status=&page=&pageSize= —— 举报单列表（站长 + 管理员）
export default defineEventHandler(async (event) => {
  await requireAdminOrOwner(event)
  const raw = queryString(event, 'status')
  const status = raw ? (['pending', 'resolved', 'dismissed'] as const).find((s) => s === raw) : undefined
  if (raw && !status) return { data: { items: [], total: 0, page: 1, pageSize: 10, hasMore: false } }
  const page = queryInt(event, 'page', 1, 1, 100000)
  const pageSize = queryInt(event, 'pageSize', 10, 1, 50)
  return { data: await listReports(getDb(event), { status: status as ReportStatus | undefined, page, pageSize }) }
})
