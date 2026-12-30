<script setup lang="ts">
// 用户管理（IA v2 §4.13 / D-033）：站长全权限，管理员只读；数据只在页面层取，行组件纯展示
// 权限差：页面按角色隐藏/禁用操作 + 服务端 requireOwner / assertNotOwner 双层守卫
import type { AdminUserItem, AdminUserListResult } from '~/types/content'
import { ADMIN_USER_PAGE_SIZE } from '~/constants/admin'
import { BRAND_NAME } from '~/constants/site-config'

definePageMeta({
  middleware: 'auth',
  requiresAuth: true,
  requiresAdmin: true,
})

const route = useRoute()
const router = useRouter()
const requestFetch = useRequestFetch()
const auth = useAuth()

const isOwner = computed(() => auth.user.value?.role === 'owner')

const query = computed(() => {
  const pick = (key: string): string => {
    const raw = route.query[key]
    return (Array.isArray(raw) ? raw[0] : raw) ?? ''
  }
  const page = Number(pick('page')) || 1
  return { q: pick('q').trim(), page: page > 0 ? Math.floor(page) : 1 }
})

const listAsync = useAsyncData<AdminUserListResult>(
  () => 'admin-users-' + query.value.q + '-' + query.value.page,
  async () => {
    if (!auth.user.value) return { items: [], total: 0, page: 1, pageSize: ADMIN_USER_PAGE_SIZE, hasMore: false }
    const res = await requestFetch<{ data: AdminUserListResult }>('/api/admin/users', {
      query: { q: query.value.q || undefined, page: query.value.page, pageSize: ADMIN_USER_PAGE_SIZE },
    })
    return res.data
  },
  { default: () => ({ items: [], total: 0, page: 1, pageSize: ADMIN_USER_PAGE_SIZE, hasMore: false }) },
)

if (import.meta.server && auth.user.value) await listAsync

const { data: listData, status: listStatus, error: listError, refresh: refreshList } = listAsync
const items = ref<AdminUserItem[]>([])
watch(listData, (value) => { items.value = [...(value?.items ?? [])] }, { immediate: true })

const searchInput = ref(query.value.q)
watch(() => query.value.q, (q) => { searchInput.value = q })

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string }; message?: string }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

const actionError = ref('')
const actionNotice = ref('')
const pendingId = ref<number | null>(null)

const pageState = computed<'error' | 'loading' | 'empty' | 'ready'>(() => {
  if (listError.value) return 'error'
  if (listStatus.value === 'pending') return 'loading'
  if (!items.value.length) return 'empty'
  return 'ready'
})

const totalPages = computed(() => Math.max(1, Math.ceil((listData.value?.total ?? 0) / (listData.value?.pageSize || ADMIN_USER_PAGE_SIZE))))

async function go(patch: { q?: string; page?: number }) {
  actionError.value = ''
  actionNotice.value = ''
  const nextQ = (patch.q ?? query.value.q).trim()
  const nextPage = patch.page ?? query.value.page
  const nextQuery: Record<string, string> = {}
  if (nextQ) nextQuery.q = nextQ
  if (nextPage > 1) nextQuery.page = String(nextPage)
  await router.replace({ query: nextQuery })
}

function submitSearch() {
  go({ q: searchInput.value, page: 1 })
}

function resetSearch() {
  searchInput.value = ''
  go({ q: '', page: 1 })
}

function retry() {
  listError.value = null
  refreshList()
}

async function mutate(id: number, path: string, body: Record<string, unknown>, notice: string) {
  if (pendingId.value !== null) return
  actionError.value = ''
  actionNotice.value = ''
  pendingId.value = id
  try {
    await $fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
    actionNotice.value = notice
    pendingId.value = null
    await refreshList()
  } catch (error) {
    actionError.value = apiMessage(error, '操作失败，请稍后重试')
    pendingId.value = null
  }
}

function changeRole(id: number, role: 'user' | 'admin') {
  const target = items.value.find((it) => it.id === id)
  mutate(id, '/api/admin/users/' + id + '/role', { role }, '已将「' + (target?.nickname ?? '用户') + '」设为' + (role === 'admin' ? '管理员' : '普通用户'))
}

function changeStatus(id: number, status: 'active' | 'banned') {
  const target = items.value.find((it) => it.id === id)
  mutate(id, '/api/admin/users/' + id + '/status', { status }, '已' + (status === 'banned' ? '禁用' : '启用') + '「' + (target?.nickname ?? '用户') + '」')
}

function removeUser(id: number) {
  const target = items.value.find((it) => it.id === id)
  mutate(id, '/api/admin/users/' + id + '/delete', {}, '已删除用户「' + (target?.nickname ?? '用户') + '」')
}

useHead({ title: computed(() => '用户管理 · 管理后台 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <div class="flex flex-col gap-6">
      <header class="relative overflow-hidden rounded-xl border border-border bg-surface p-6 md:p-8">
        <div class="mesh-bg dot-pattern pointer-events-none absolute inset-0 -z-10 rounded-xl opacity-70" aria-hidden="true" />
        <p class="inline-flex items-center gap-2 text-caption font-medium uppercase tracking-wide text-accent">
          <BaseIcon name="shield" size="sm" />
          管理后台 · 用户管理
        </p>
        <h1 class="mt-2 font-serif text-h1 text-ink">用户管理</h1>
        <p class="mt-2 max-w-prose text-body text-ink-soft">
          {{ isOwner ? '全权限：可改角色、禁用启用、删除用户；站长账号受保护。' : '只读查看：改角色、禁用与删除仅站长可操作。' }}
        </p>
        <div class="mt-4 flex flex-wrap items-center gap-2">
          <BaseButton variant="secondary" size="sm" to="/admin">
            <BaseIcon name="arrow-left" size="sm" />
            返回管理后台
          </BaseButton>
          <BaseTag>{{ isOwner ? '当前身份：站长' : '当前身份：管理员（只读）' }}</BaseTag>
        </div>
      </header>

      <form class="flex flex-wrap items-end gap-3" role="search" @submit.prevent="submitSearch">
        <div class="min-w-0 flex-1 sm:max-w-sm">
          <label for="admin-user-search" class="text-small font-medium text-ink">搜索用户</label>
          <input
            id="admin-user-search"
            v-model="searchInput"
            type="search"
            name="q"
            maxlength="60"
            placeholder="昵称或邮箱"
            class="mt-2 min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
          >
        </div>
        <BaseButton type="submit" size="md">搜索</BaseButton>
        <BaseButton v-if="query.q" variant="secondary" size="md" @click="resetSearch">清除</BaseButton>
      </form>

      <p v-if="actionError" role="alert" class="rounded-md border border-danger px-4 py-2 text-small text-danger">{{ actionError }}</p>
      <p v-if="actionNotice" role="status" class="rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ actionNotice }}</p>

      <ErrorState v-if="pageState === 'error'" preset="E-1" heading="用户管理" @retry="retry" />

      <div v-else-if="pageState === 'loading'" role="status" aria-busy="true">
        <span class="sr-only">加载中</span>
        <div class="space-y-4" aria-hidden="true">
          <SkeletonCard v-for="n in 4" :key="n" :media="false" :rows="3" />
        </div>
      </div>

      <template v-else-if="pageState === 'empty'">
        <h2 class="sr-only">用户列表</h2>
        <EmptyState
          variant="missing"
          :title="query.q ? '没有匹配的用户' : '还没有用户'"
          :description="query.q ? '换个昵称或邮箱关键词再试试。' : '新用户注册后会出现在这里。'"
        />
      </template>

      <template v-else>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="sr-only">用户列表</h2>
          <p class="text-small text-ink-soft" role="status">共 {{ listData.total }} 位用户 · 第 {{ listData.page }} / {{ totalPages }} 页</p>
        </div>
        <ul class="grid gap-4 lg:grid-cols-2">
          <AdminUserRow
            v-for="item in items"
            :key="item.id"
            :item="item"
            :can-manage="isOwner"
            :pending="pendingId === item.id"
            @role="changeRole"
            @status="changeStatus"
            @remove="removeUser"
          />
        </ul>
        <nav v-if="totalPages > 1" class="flex flex-wrap items-center justify-center gap-3" aria-label="分页">
          <BaseButton variant="secondary" size="sm" :disabled="query.page <= 1" @click="go({ page: query.page - 1 })">上一页</BaseButton>
          <span class="tabular text-small text-ink-soft">第 {{ listData.page }} / {{ totalPages }} 页</span>
          <BaseButton variant="secondary" size="sm" :disabled="!listData.hasMore" @click="go({ page: query.page + 1 })">下一页</BaseButton>
        </nav>
      </template>
    </div>
  </BaseContainer>
</template>
