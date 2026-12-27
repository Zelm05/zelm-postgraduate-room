// 私信 / 通知页面层常量（v2 R7 / D-031）：纯常量，无运行时依赖；好友 tab 常量随 /friends 下线移除（v3 V1）

export const NOTIFICATION_FILTER_KEYS = ['all', 'friend', 'comment', 'like', 'system'] as const
export type NotificationFilterKey = (typeof NOTIFICATION_FILTER_KEYS)[number]

export const NOTIFICATION_FILTER_LABELS: Record<NotificationFilterKey, string> = {
  all: '全部',
  friend: '好友申请',
  comment: '回复',
  like: '点赞收藏',
  system: '系统',
}

// 映射到 GET /api/notifications?type=...（空串=不带 type，返回全部）；类型取值与 queries/notifications.ts 的 NOTIFICATION_TYPES 对齐
export const NOTIFICATION_FILTER_TYPES: Record<NotificationFilterKey, string> = {
  all: '',
  friend: 'friend_request,friend_accepted',
  comment: 'comment',
  like: 'like,favorite',
  system: 'system,admin',
}

export const CHAT_POLL_INTERVAL_MS = 5000
export const NOTIFICATION_UNREAD_POLL_INTERVAL_MS = 5000
export const CHAT_MESSAGE_MAX = 2000
