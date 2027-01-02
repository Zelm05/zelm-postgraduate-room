<script setup lang="ts">
// F4（D-055）：举报审核页（站长 + 管理员；GET /api/admin/reports + POST /api/admin/reports/:id/status）
import { BRAND_NAME } from '~/constants/site-config'
import { formatDateTime, toDateTimeAttr } from '~/utils/format'

definePageMeta({ middleware: 'auth', requiresAuth: true, requiresAdmin: true })

type ReportStatus = 'pending' | 'resolved' | 'dismissed'
interface ReportRow {
  id: number
  target_type: 'post' | 'comment'
  target_id: number
  reporter_id: number
  reporter_nickname: string
  reason: string
  status: ReportStatus
  handled_at: string | null
  created_at: string
}

const requestFetch = useRequestFetch()
const user = useAuthUser()
const route = useRoute()
const status = computed(() => {
  const raw = String(route.query.status ?? 'pending')
  return (['pending', 'resolved', 'dismissed'] as const).find((s) => s === raw) ?? 'pending'
})
const page = computed(() => {
  const n = Number(route.query.page ?? 1)
  return Number.isSafeInteger(n) && n >= 1 ? Math.min(n, 100000) : 1
})
const pageSize = 10
const busyId = ref<number | null>(null)
const actionError = ref('')

const reportsAsync = useAsyncData(
  () => 'admin-reports-' + status.value + '-' + page.value,
  async () => {
    if (!user.value) return { items: [], total: 0, hasMore: false }
    const res = await requestFetch<{ data: { items: ReportRow[]; total: number; hasMore: boolean } }>(
      '/api/admin/reports?status=' + status.value + '&page=' + page.value + '&pageSize=' + pageSize,
    )
    return res.data
  },
  { default: () => ({ items: [], total: 0, hasMore: false }) },
)
if (import.meta.server && user.value) await reportsAsync
const { data, status: fetchStatus, error, refresh } = reportsAsync

function switchFilter(next: ReportStatus) {
  navigateTo({ path: '/admin/reports', query: { status: next } })
}
function goPage(n: number) {
  navigateTo({ path: '/admin/reports', query: { status: status.value, page: n > 1 ? n : undefined } })
}

async function handle(id: number, next: 'resolved' | 'dismissed') {
  if (busyId.value !== null) return
  busyId.value = id
  actionError.value = ''
  try {
    await $fetch('/api/admin/reports/' + id + '/status', { method: 'POST', body: { status: next } })
    await refresh()
  } catch (e) {
    actionError.value = (e as { data?: { message?: string } })?.data?.message || '处理失败，请稍后再试'
  } finally {
    busyId.value = null
  }
}

useHead({ title: computed(() => '举报审核 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <h1 class="font-serif text-h1 text-ink">举报审核</h1>
    <div role="group" aria-label="举报状态筛选" class="mt-4 flex flex-wrap gap-2">
      <BaseButton
        v-for="tab in (['pending', 'resolved', 'dismissed'] as const)"
        :key="tab"
        variant="secondary"
        size="sm"
        :aria-current="status === tab ? 'true' : undefined"
        @click="switchFilter(tab)"
      >{{ tab === 'pending' ? '待处理' : tab === 'resolved' ? '已处理' : '已驳回' }}</BaseButton>
    </div>

    <ErrorState v-if="error" preset="E-1" @retry="refresh()" />
    <div v-else-if="fetchStatus === 'pending'" role="status" aria-busy="true">
      <span class="sr-only">加载中</span>
      <SkeletonBlock v-for="n in 3" :key="n" class="mt-4 h-20" />
    </div>
    <EmptyState v-else-if="!data.items.length" :title="status === 'pending' ? '暂无待处理举报' : '当前筛选下没有举报记录'" description="切换状态筛选可查看其它处理记录。" />
    <ul v-else class="mt-4 flex flex-col gap-3">
      <li v-for="item in data.items" :key="item.id">
        <BaseCard class="p-4 md:p-5">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-ink-faint">
            <span>单号 <span class="tabular">#{{ item.id }}</span></span>
            <span>{{ item.target_type === 'post' ? '帖子' : '评论' }} #{{ item.target_id }}</span>
            <span>举报人：{{ item.reporter_nickname || '用户 ' + item.reporter_id }}</span>
            <time :datetime="toDateTimeAttr(item.created_at)">{{ formatDateTime(item.created_at) }}</time>
          </div>
          <p class="mt-2 whitespace-pre-line text-small text-ink">{{ item.reason }}</p>
          <div v-if="item.status === 'pending'" class="mt-3 flex flex-wrap gap-2">
            <BaseButton size="sm" :disabled="busyId === item.id" @click="handle(item.id, 'resolved')">标记已处理</BaseButton>
            <BaseButton variant="secondary" size="sm" :disabled="busyId === item.id" @click="handle(item.id, 'dismissed')">驳回</BaseButton>
          </div>
        </BaseCard>
      </li>
    </ul>
    <p v-if="actionError" role="alert" class="mt-3 text-small text-danger">{{ actionError }}</p>

    <nav v-if="data.total > pageSize" aria-label="举报分页" class="mt-6 flex flex-wrap items-center justify-center gap-2">
      <BaseButton variant="secondary" size="sm" :disabled="page <= 1" @click="goPage(page - 1)">上一页</BaseButton>
      <span class="tabular text-small text-ink-soft" aria-current="page">第 {{ page }} / {{ Math.ceil(data.total / pageSize) }} 页</span>
      <BaseButton variant="secondary" size="sm" :disabled="!data.hasMore" @click="goPage(page + 1)">下一页</BaseButton>
    </nav>
  </BaseContainer>
</template>
