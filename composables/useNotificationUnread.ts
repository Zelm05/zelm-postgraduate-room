import type { Ref } from 'vue'
import type { AuthUser } from '~/types/content'
import { NOTIFICATION_UNREAD_POLL_INTERVAL_MS } from '~/constants/social'
import { normalizeUnreadCount } from '~/utils/notifications'

// 阶段 7（m15398）：全站未读通知数唯一状态（useState 进 SSR payload）；AppHeader 徽章与通知页共用。
export function useNotificationUnreadCount(): Ref<number> {
  return useState<number>('notification-unread-count', () => 0)
}

export function setNotificationUnreadCount(value: unknown): void {
  useNotificationUnreadCount().value = normalizeUnreadCount(value)
}

// 5s 轮询（复用聊天页模式：document.hidden 暂停、登录态变化启停、onUnmounted 清理）；未登录不发起请求。
export function useNotificationUnreadPolling() {
  const user = useAuthUser()
  const unreadCount = useNotificationUnreadCount()
  let timer: ReturnType<typeof setInterval> | null = null
  let inflight = false

  async function refreshUnreadCount(): Promise<void> {
    if (!user.value) return
    if (typeof document !== 'undefined' && document.hidden) return
    if (inflight) return
    inflight = true
    try {
      const res = await $fetch<{ data: { unreadCount: number } }>('/api/notifications/unread-count')
      setNotificationUnreadCount(res.data.unreadCount)
    } catch {
      // 轮询失败静默，下个周期再试
    } finally {
      inflight = false
    }
  }

  function stopPolling() {
    if (timer !== null) {
      clearInterval(timer)
      timer = null
    }
  }

  function startPolling() {
    stopPolling()
    timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      void refreshUnreadCount()
    }, NOTIFICATION_UNREAD_POLL_INTERVAL_MS)
  }

  function onVisibilityChange() {
    if (typeof document !== 'undefined' && !document.hidden) void refreshUnreadCount()
  }

  onMounted(() => {
    if (user.value) {
      void refreshUnreadCount()
      startPolling()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
  })

  watch(user, (next: AuthUser | null) => {
    if (next) {
      void refreshUnreadCount()
      startPolling()
    } else {
      stopPolling()
      setNotificationUnreadCount(0)
    }
  })

  onUnmounted(() => {
    stopPolling()
    document.removeEventListener('visibilitychange', onVisibilityChange)
  })

  return { unreadCount, refreshUnreadCount }
}
