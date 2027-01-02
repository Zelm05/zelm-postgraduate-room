<script setup lang="ts">
// 通知页（IA v2 §4.7 / D-031）：类型筛选（role=group + aria-current）+ 单条已读 + 全部已读；数据只在页面层取
import type { NotificationItem as Notification } from '~/types/content'
import {
  NOTIFICATION_FILTER_KEYS,
  NOTIFICATION_FILTER_LABELS,
  NOTIFICATION_FILTER_TYPES,
  type NotificationFilterKey,
} from '~/constants/social'
import { BRAND_NAME } from '~/constants/site-config'
import { normalizeUnreadCount } from '~/utils/notifications'

definePageMeta({ middleware: 'auth', requiresAuth: true })

interface NotificationListResult {
  items: Notification[]
  unreadCount: number
  total: number
  hasMore: boolean
}

const NOTIFICATION_PAGE_SIZE = 20
const emptyResult = (): NotificationListResult => ({ items: [], unreadCount: 0, total: 0, hasMore: false })

const route = useRoute()
const router = useRouter()
const requestFetch = useRequestFetch()
const user = useAuthUser()

const activeFilter = computed<NotificationFilterKey>(() => {
  const raw = Array.isArray(route.query.type) ? route.query.type[0] : route.query.type
  return (NOTIFICATION_FILTER_KEYS as readonly string[]).includes(raw ?? '') ? (raw as NotificationFilterKey) : 'all'
})

const currentPage = computed<number>(() => {
  const raw = Array.isArray(route.query.page) ? route.query.page[0] : route.query.page
  const n = Number(raw ?? '1')
  return Number.isFinite(n) && n >= 1 ? Math.trunc(n) : 1
})

function fetchNotifications(filter: NotificationFilterKey, page: number) {
  const type = NOTIFICATION_FILTER_TYPES[filter]
  const query: Record<string, string | number> = { offset: (page - 1) * NOTIFICATION_PAGE_SIZE, limit: NOTIFICATION_PAGE_SIZE }
  if (type) query.type = type
  return requestFetch<{ data: NotificationListResult }>('/api/notifications', { query })
}

const listAsync = useAsyncData<NotificationListResult>(
  () => 'notifications-' + activeFilter.value + '-' + currentPage.value + '-' + (user.value?.id ?? 0),
  async () => {
    if (!user.value) return emptyResult()
    const res = await fetchNotifications(activeFilter.value, currentPage.value)
    return res.data
  },
  { default: emptyResult },
)

if (import.meta.server && user.value) await listAsync

const { data: listData, status: listStatus, error: listError, refresh: refreshList } = listAsync

const items = ref<Notification[]>([])
const unreadCount = ref(0)
const total = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / NOTIFICATION_PAGE_SIZE)))

// 阶段 7（m15398）：路由进入 /notifications 后以页面列表结果同步全站未读数（AppHeader 徽章同一份 useState）
// SSR 阶段只更新本页显示；全局 useState 在客户端挂载后再同步，避免 AppHeader 首屏 HTML 与 payload 不一致的 hydration mismatch
let pageMounted = false
function syncGlobalUnread(value: number) {
  if (pageMounted) setNotificationUnreadCount(value)
}
onMounted(() => {
  pageMounted = true
  setNotificationUnreadCount(unreadCount.value)
})
watch(listData, (value) => {
  items.value = [...(value?.items ?? [])]
  unreadCount.value = normalizeUnreadCount(value?.unreadCount)
  total.value = Math.max(0, Math.trunc(value?.total ?? 0) || 0)
  syncGlobalUnread(unreadCount.value)
}, { immediate: true })

const updatingIds = reactive(new Set<number>())
const markingAll = ref(false)
const actionError = ref('')
const actionNotice = ref('')

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string } }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

// 状态机：error > loading > empty > ready
const pageState = computed<'error' | 'loading' | 'empty' | 'ready'>(() => {
  if (listError.value) return 'error'
  if (listStatus.value === 'pending') return 'loading'
  if (!items.value.length) return 'empty'
  return 'ready'
})

async function selectFilter(filter: NotificationFilterKey) {
  if (filter === activeFilter.value) return
  actionError.value = ''
  actionNotice.value = ''
  await router.replace({ query: { ...route.query, type: filter === 'all' ? undefined : filter, page: undefined } })
}

function goPage(page: number) {
  const target = Math.min(Math.max(1, page), totalPages.value)
  if (target === currentPage.value) return
  actionError.value = ''
  actionNotice.value = ''
  void router.replace({ query: { ...route.query, page: target > 1 ? String(target) : undefined } })
}

function filterClass(filter: NotificationFilterKey): string {
  const base = 'inline-flex min-h-touch items-center gap-2 rounded-pill px-4 text-small font-medium transition-colors focus-visible:outline-none focus-visible:shadow-focus'
  return filter === activeFilter.value
    ? base + ' bg-accent text-on-accent'
    : base + ' bg-surface text-ink-soft hover:bg-accent-soft hover:text-ink'
}

async function markRead(notificationId: number) {
  if (updatingIds.has(notificationId)) return
  updatingIds.add(notificationId)
  actionError.value = ''
  actionNotice.value = ''
  try {
    const res = await requestFetch<{ data: { ok: boolean; unreadCount: number } }>(
      '/api/notifications/' + notificationId + '/read',
      { method: 'POST' },
    )
    const target = items.value.find((item) => item.id === notificationId)
    if (target) target.is_read = true
    // 以服务端返回的未读数为准，立即同步到全站徽章
    unreadCount.value = normalizeUnreadCount(res.data.unreadCount)
    syncGlobalUnread(unreadCount.value)
  } catch (error) {
    actionError.value = apiMessage(error, '标记已读失败，请稍后重试')
  } finally {
    updatingIds.delete(notificationId)
  }
}

async function openNotification(notification: Notification) {
  await markRead(notification.id)
  if (notification.link) await navigateTo(notification.link)
}

async function markAllRead() {
  if (markingAll.value) return
  markingAll.value = true
  actionError.value = ''
  actionNotice.value = ''
  try {
    const res = await requestFetch<{ data: { ok: boolean; changed: number; unreadCount: number } }>(
      '/api/notifications/read-all',
      { method: 'POST' },
    )
    for (const item of items.value) item.is_read = true
    unreadCount.value = normalizeUnreadCount(res.data.unreadCount)
    syncGlobalUnread(unreadCount.value)
    actionNotice.value = res.data.changed > 0 ? '已把 ' + res.data.changed + ' 条通知标为已读' : '没有未读通知'
  } catch (error) {
    actionError.value = apiMessage(error, '全部已读失败，请稍后重试')
  } finally {
    markingAll.value = false
  }
}

function retryPage() {
  listError.value = null
  refreshList()
}

useHead({ title: computed(() => '通知 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-content">
    <header class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="font-serif text-h1 text-ink">通知</h1>
        <p class="mt-2 max-w-prose text-body text-ink-soft">
          好友申请、回复、点赞收藏和系统消息都汇总在这里。
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <span
          class="tabular inline-flex min-h-touch items-center gap-2 rounded-pill border border-border bg-surface px-4 text-small text-ink-soft"
          :aria-label="'未读通知 ' + unreadCount + ' 条'"
        >
          未读
          <span
            class="inline-flex min-w-5 items-center justify-center rounded-pill px-2 text-caption font-semibold"
            :class="unreadCount > 0 ? 'bg-accent text-on-accent' : 'bg-surface-muted text-ink-faint'"
            aria-hidden="true"
          >{{ unreadCount > 99 ? '99+' : unreadCount }}</span>
        </span>
        <BaseButton
          variant="secondary"
          size="sm"
          :disabled="markingAll || unreadCount === 0"
          @click="markAllRead"
        >
          <BaseIcon name="check" size="sm" />
          {{ markingAll ? '处理中…' : '全部已读' }}
        </BaseButton>
      </div>
    </header>

    <div
      role="group"
      aria-label="通知类型筛选"
      class="mt-6 flex flex-wrap gap-2"
    >
      <button
        v-for="filter in NOTIFICATION_FILTER_KEYS"
        :key="filter"
        type="button"
        :aria-current="filter === activeFilter ? 'true' : undefined"
        :aria-pressed="filter === activeFilter ? 'true' : 'false'"
        :class="filterClass(filter)"
        @click="selectFilter(filter)"
      >
        {{ NOTIFICATION_FILTER_LABELS[filter] }}
      </button>
    </div>

    <p v-if="actionError" role="alert" class="mt-4 rounded-md border border-danger px-4 py-2 text-small text-danger">{{ actionError }}</p>
    <p v-if="actionNotice" role="status" class="mt-4 rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ actionNotice }}</p>

    <section class="mt-4" aria-label="通知列表">
      <ErrorState v-if="pageState === 'error'" preset="E-1" @retry="retryPage" />

      <template v-else-if="pageState === 'loading'">
        <div role="status" aria-busy="true">
          <span class="sr-only">通知加载中</span>
          <ul class="space-y-3" aria-hidden="true">
            <li v-for="n in 3" :key="n" class="flex items-start gap-3 rounded-lg border border-border bg-surface p-4">
              <SkeletonBlock rounded="pill" class="h-10 w-10 shrink-0" />
              <div class="flex-1 space-y-2">
                <SkeletonBlock class="h-4 w-1/3" />
                <SkeletonBlock class="h-3 w-2/3" />
              </div>
            </li>
          </ul>
        </div>
      </template>

      <div v-else-if="pageState === 'empty'">
        <EmptyState preset="N-1" />
      </div>

      <template v-else>
        <h2 class="sr-only">{{ NOTIFICATION_FILTER_LABELS[activeFilter] }}通知（{{ items.length }}）</h2>
        <ul class="space-y-3">
          <NotificationItem
            v-for="notification in items"
            :key="notification.id"
            :notification="notification"
            :updating="updatingIds.has(notification.id)"
            @read="markRead"
            @open="openNotification"
          />
        </ul>

        <nav v-if="totalPages > 1" class="mt-6 flex flex-wrap items-center justify-center gap-2" aria-label="通知分页">
          <BaseButton variant="secondary" size="sm" :disabled="currentPage <= 1" @click="goPage(currentPage - 1)">上一页</BaseButton>
          <span class="tabular text-small text-ink-soft" aria-current="page">第 {{ currentPage }} / {{ totalPages }} 页</span>
          <BaseButton variant="secondary" size="sm" :disabled="currentPage >= totalPages" @click="goPage(currentPage + 1)">下一页</BaseButton>
          <span class="w-full text-center text-caption text-ink-faint tabular">共 {{ total }} 条</span>
        </nav>
      </template>
    </section>
  </BaseContainer>
</template>
