import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { countUnreadNotifications, markAllNotificationsRead } from '~/queries/notifications'

// POST /api/notifications/read-all —— 全部标为已读（登录）；阶段 7（m15398）返回更新后的 unreadCount 供前端即时清零
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const db = getDb(event)
  const changed = await markAllNotificationsRead(db, user.id)
  const unreadCount = await countUnreadNotifications(db, user.id)
  return { data: { ok: true, changed, unreadCount } }
})
