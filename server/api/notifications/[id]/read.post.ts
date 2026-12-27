import { getDb } from '../../../utils/db'
import { requireUser } from '../../../utils/auth'
import { notFound, parseIdParam } from '../../../utils/api'
import { countUnreadNotifications, markNotificationRead } from '~/queries/notifications'

// POST /api/notifications/:id/read —— 标记单条已读（仅本人通知）；阶段 7（m15398）返回更新后的 unreadCount
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = parseIdParam(event)
  const db = getDb(event)
  const ok = await markNotificationRead(db, id, user.id)
  if (!ok) notFound('通知不存在')
  const unreadCount = await countUnreadNotifications(db, user.id)
  return { data: { ok: true, unreadCount } }
})
