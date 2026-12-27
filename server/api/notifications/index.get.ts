import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { badRequest, queryInt, queryString } from '../../utils/api'
import { listNotifications, NOTIFICATION_TYPES, type NotificationType } from '~/queries/notifications'

// GET /api/notifications?type=like,comment&limit=50 —— 我的通知（登录）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const rawType = queryString(event, 'type')
  let types: NotificationType[] | undefined
  if (rawType) {
    const parts = rawType.split(',').map((s) => s.trim()).filter(Boolean)
    if (parts.some((t) => !NOTIFICATION_TYPES.includes(t as NotificationType))) badRequest('type 不合法')
    types = parts as NotificationType[]
  }
  const limit = queryInt(event, 'limit', 50, 1, 100)
  const data = await listNotifications(getDb(event), user.id, { types, limit })
  return { data }
})
