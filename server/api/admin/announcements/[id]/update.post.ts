import { getDb } from '../../../../utils/db'
import { readJsonBody, requireAdminOrOwner } from '../../../../utils/auth'
import { notFound, parseIdParam, requireText } from '../../../../utils/api'
import { parseFlag } from '../../../../utils/content'
import { getAnnouncementById, updateAnnouncement } from '~/queries/announcements'
import { ADMIN_ANNOUNCEMENT_CONTENT_MAX, ADMIN_ANNOUNCEMENT_TITLE_MAX } from '~/constants/admin'

// POST /api/admin/announcements/:id/update —— 编辑公告（未传的 pinned/active 沿用当前值）
export default defineEventHandler(async (event) => {
  await requireAdminOrOwner(event)
  const id = parseIdParam(event)
  const db = getDb(event)
  const current = await getAnnouncementById(db, id)
  if (!current) notFound('公告不存在')
  const body = await readJsonBody(event)
  const title = requireText(body.title, '标题', 1, ADMIN_ANNOUNCEMENT_TITLE_MAX)
  const content = requireText(body.content, '正文', 1, ADMIN_ANNOUNCEMENT_CONTENT_MAX)
  const pinned = parseFlag(body.pinned, 'pinned', current.pinned ? 1 : 0) === 1
  const active = parseFlag(body.active, 'active', current.active ? 1 : 0) === 1
  const item = await updateAnnouncement(db, id, { title, content, pinned, active })
  if (!item) notFound('公告不存在')
  return { data: item }
})
