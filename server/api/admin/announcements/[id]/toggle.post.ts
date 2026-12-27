import { getDb } from '../../../../utils/db'
import { requireAdminOrOwner } from '../../../../utils/auth'
import { notFound, parseIdParam } from '../../../../utils/api'
import { toggleAnnouncement } from '~/queries/announcements'

// POST /api/admin/announcements/:id/toggle —— 启用 / 停用公告（翻转 active）
export default defineEventHandler(async (event) => {
  await requireAdminOrOwner(event)
  const id = parseIdParam(event)
  const item = await toggleAnnouncement(getDb(event), id)
  if (!item) notFound('公告不存在')
  return { data: item }
})
