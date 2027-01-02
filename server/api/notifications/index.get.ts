import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { badRequest, queryInt, queryString } from '../../utils/api'
import { listNotifications, NOTIFICATION_TYPES, type NotificationType } from '~/queries/notifications'

// GET /api/notifications?type=like,comment&offset=0&limit=20 —— 我的通知（登录）
// F2：offset 分页（默认 0，范围 0–100000）；limit 默认 20、范围 1–100（兼容显式 limit=50）
// 返回 { items, unreadCount, total, hasMore }：total 为同筛选条件全部条数，unreadCount 为全量未读数
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const rawType = queryString(event, 'type')
  let types: NotificationType[] | undefined
  if (rawType) {
    const parts = rawType.split(',').map((s) => s.trim()).filter(Boolean)
    if (parts.some((t) => !NOTIFICATION_TYPES.includes(t as NotificationType))) badRequest('type 不合法')
    types = parts as NotificationType[]
  }
  const limit = queryInt(event, 'limit', 20, 1, 100)
  const offset = queryInt(event, 'offset', 0, 0, 100000)
  const data = await listNotifications(getDb(event), user.id, { types, limit, offset })
  return { data }
})
