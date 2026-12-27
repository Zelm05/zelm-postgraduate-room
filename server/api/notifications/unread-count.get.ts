import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { countUnreadNotifications } from '~/queries/notifications'

// 阶段 7（m15398）：GET /api/notifications/unread-count —— 当前用户未读通知数（登录）
// 只做一次 COUNT(*)，前端 5s 轮询与已读回执后同步计数都读这里；未登录由 requireUser 返回 401，前端未登录时不发起请求。
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const unreadCount = await countUnreadNotifications(getDb(event), user.id)
  return { data: { unreadCount } }
})
