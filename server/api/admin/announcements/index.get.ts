import { getDb } from '../../../utils/db'
import { requireAdminOrOwner } from '../../../utils/auth'
import { listAllAnnouncements } from '~/queries/announcements'

// GET /api/admin/announcements —— 公告列表（站长 + 管理员；含停用公告）
export default defineEventHandler(async (event) => {
  await requireAdminOrOwner(event)
  const items = await listAllAnnouncements(getDb(event))
  return { data: { items, total: items.length } }
})
