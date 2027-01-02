import { getDb } from '../../utils/db'
import { requireAdminOrOwner } from '../../utils/auth'
import { getAdminDashboard } from '~/queries/f4'

// GET /api/admin/dashboard —— 管理看板只读聚合（站长 + 管理员）
export default defineEventHandler(async (event) => {
  await requireAdminOrOwner(event)
  return { data: await getAdminDashboard(getDb(event)) }
})
