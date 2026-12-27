import { getDb } from '../../../../utils/db'
import { requireAdminOrOwner } from '../../../../utils/auth'
import { notFound, parseIdParam } from '../../../../utils/api'
import { deleteAnnouncement } from '~/queries/announcements'

// POST /api/admin/announcements/:id/delete —— 硬删除公告（announcements 无外键引用，删除后不可恢复）
export default defineEventHandler(async (event) => {
  await requireAdminOrOwner(event)
  const id = parseIdParam(event)
  const ok = await deleteAnnouncement(getDb(event), id)
  if (!ok) notFound('公告不存在')
  return { data: { ok: true, id } }
})
