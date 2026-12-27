import { getDb } from '../../../utils/db'
import { readJsonBody, requireAdminOrOwner } from '../../../utils/auth'
import { requireText } from '../../../utils/api'
import { parseFlag } from '../../../utils/content'
import { createAnnouncement } from '~/queries/announcements'
import { ADMIN_ANNOUNCEMENT_CONTENT_MAX, ADMIN_ANNOUNCEMENT_TITLE_MAX } from '~/constants/admin'

// POST /api/admin/announcements —— 新增公告（站长 + 管理员）{ title, content, pinned?, active? }
export default defineEventHandler(async (event) => {
  const user = await requireAdminOrOwner(event)
  const body = await readJsonBody(event)
  const title = requireText(body.title, '标题', 1, ADMIN_ANNOUNCEMENT_TITLE_MAX)
  const content = requireText(body.content, '正文', 1, ADMIN_ANNOUNCEMENT_CONTENT_MAX)
  const pinned = parseFlag(body.pinned, 'pinned', 0) === 1
  const active = parseFlag(body.active, 'active', 1) === 1
  const item = await createAnnouncement(getDb(event), user.id, { title, content, pinned, active })
  setResponseStatus(event, 201)
  return { data: item }
})
