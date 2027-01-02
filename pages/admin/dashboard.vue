<script setup lang="ts">
// F4（D-055）：管理后台数据看板（只读聚合；GET /api/admin/dashboard）
import { BRAND_NAME } from '~/constants/site-config'

definePageMeta({ middleware: 'auth', requiresAuth: true, requiresAdmin: true })

const requestFetch = useRequestFetch()
const user = useAuthUser()
const dashboardAsync = useAsyncData(
  () => 'admin-dashboard',
  async () => {
    if (!user.value) return null
    const res = await requestFetch<{ data: {
      userCount: number; posts7d: number; comments7d: number
      activeToday: number; attachmentCount: number; attachmentBytes: number; rateLimitHits: number
    } }>('/api/admin/dashboard')
    return res.data
  },
)
if (import.meta.server && user.value) await dashboardAsync
const { data, error, refresh } = dashboardAsync

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
}

const cards = computed(() => {
  const d = data.value
  if (!d) return []
  return [
    { key: 'users', label: '活跃用户', value: String(d.userCount), note: '状态为 active 的账号数' },
    { key: 'posts', label: '近 7 日帖子', value: String(d.posts7d), note: '最近 7 天新增帖子' },
    { key: 'comments', label: '近 7 日评论', value: String(d.comments7d), note: '最近 7 天新增评论' },
    { key: 'active', label: '今日活跃', value: String(d.activeToday), note: '今日登录过的账号数' },
    { key: 'attachments', label: '附件总数', value: String(d.attachmentCount), note: '累计上传文件' },
    { key: 'bytes', label: '附件体积', value: formatBytes(d.attachmentBytes), note: 'attachment size_bytes 合计' },
    { key: 'rate', label: '限流记录', value: String(d.rateLimitHits), note: 'rate_limits 表当前行数' },
  ]
})

useHead({ title: computed(() => '数据看板 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <h1 class="font-serif text-h1 text-ink">数据看板</h1>
    <p class="mt-2 text-small text-ink-soft">只读聚合，来自 D1 现有表，不额外写入。</p>
    <ErrorState v-if="error" preset="E-1" @retry="refresh()" />
    <dl v-else-if="data" class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <BaseCard v-for="card in cards" :key="card.key" class="p-4 md:p-5">
        <dt class="text-caption text-ink-faint">{{ card.label }}</dt>
        <dd class="tabular mt-1 font-serif text-h2 text-ink">{{ card.value }}</dd>
        <p class="mt-1 text-caption text-ink-soft">{{ card.note }}</p>
      </BaseCard>
    </dl>
  </BaseContainer>
</template>
