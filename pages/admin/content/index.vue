<script setup lang="ts">
// 内容管理（IA v2 §4.13 / D-033；阶段 9 扩表与分页）：五 tab（帖子/评论/日记/资料/作品），站长 + 管理员都可审核删除；删除需二次确认
import type { AdminContentItem, AdminContentListResult, AdminContentType } from '~/types/content'
import { ADMIN_CONTENT_PAGE_SIZE, ADMIN_CONTENT_TAB_HINTS, ADMIN_CONTENT_TAB_KEYS, ADMIN_CONTENT_TAB_LABELS } from '~/constants/admin'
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

const tabs = ADMIN_CONTENT_TAB_KEYS

function pickQuery(key: string): string {
  const raw = route.query[key]
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' ? value : ''
}

const activeTab = computed<AdminContentType>(() => {
  const raw = pickQuery('type')
  return (tabs as readonly string[]).includes(raw) ? (raw as AdminContentType) : 'posts'
})

const query = computed(() => {
  const page = Number(pickQuery('page')) || 1
  return { q: pickQuery('q').trim(), page: page > 0 ? Math.floor(page) : 1 }
})

const DEFAULT_RESULT: AdminContentListResult = { items: [], total: 0, page: 1, pageSize: ADMIN_CONTENT_PAGE_SIZE, hasMore: false }

const contentAsync = useAsyncData<AdminContentListResult>(
  () => 'admin-content-' + activeTab.value + '-' + query.value.q + '-' + query.value.page,
  async () => {
    if (!auth.user.value) return DEFAULT_RESULT
    const res = await requestFetch<{ data: AdminContentListResult }>('/api/admin/content', {
      query: {
        type: activeTab.value,
        q: query.value.q || undefined,
        page: query.value.page,
        pageSize: ADMIN_CONTENT_PAGE_SIZE,
      },
    })
    return res.data
  },
  { default: () => ({ ...DEFAULT_RESULT }) },
)

if (import.meta.server && auth.user.value) await contentAsync

const { data: contentData, status: contentStatus, error: contentError, refresh: refreshContent } = contentAsync
const items = ref<AdminContentItem[]>([])
watch(contentData, (value) => { items.value = [...(value?.items ?? [])] }, { immediate: true })

const searchInput = ref(query.value.q)
watch(() => query.value.q, (q) => { searchInput.value = q })

const totalPages = computed(() => Math.max(1, Math.ceil((contentData.value?.total ?? 0) / (contentData.value?.pageSize || ADMIN_CONTENT_PAGE_SIZE))))

const actionError = ref('')
const actionNotice = ref('')
const removingId = ref<number | null>(null)

const pageState = computed<'error' | 'loading' | 'empty' | 'ready'>(() => {
  if (contentError.value) return 'error'
  if (contentStatus.value === 'pending') return 'loading'
  if (!items.value.length) return 'empty'
  return 'ready'
})

const tabButtons = ref<HTMLButtonElement[]>([])

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string }; message?: string }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

async function applyQuery(patch: { type?: AdminContentType; q?: string; page?: number }) {
  const nextType = patch.type ?? activeTab.value
  const nextQ = (patch.q ?? query.value.q).trim()
  const nextPage = patch.page ?? query.value.page
  const nextQuery: Record<string, string> = { type: nextType }
  if (nextQ) nextQuery.q = nextQ
  if (nextPage > 1) nextQuery.page = String(nextPage)
  await router.replace({ query: nextQuery })
}

async function selectTab(tab: AdminContentType) {
  if (tab === activeTab.value) return
  actionError.value = ''
  actionNotice.value = ''
  // 切换类型时清空搜索词与页码
  await router.replace({ query: { type: tab } })
}

async function onTabKeydown(event: KeyboardEvent, index: number) {
  let next = -1
  if (event.key === 'ArrowRight') next = (index + 1) % tabs.length
  else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = tabs.length - 1
  if (next < 0) return
  event.preventDefault()
  await selectTab(tabs[next]!)
  await nextTick()
  tabButtons.value[next]?.focus()
}

function submitSearch() {
  applyQuery({ q: searchInput.value, page: 1 })
}

function resetSearch() {
  searchInput.value = ''
  applyQuery({ q: '', page: 1 })
}

function go(page: number) {
  applyQuery({ page })
}

function retry() {
  contentError.value = null
  refreshContent()
}

async function removeContent(id: number, type: AdminContentType) {
  if (removingId.value !== null) return
  actionError.value = ''
  actionNotice.value = ''
  removingId.value = id
  const target = items.value.find((it) => it.id === id && it.type === type)
  try {
    await $fetch('/api/admin/content/' + id + '/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { type },
    })
    items.value = items.value.filter((it) => !(it.id === id && it.type === type))
    actionNotice.value = '已删除「' + (target?.title ?? '内容') + '」'
    removingId.value = null
    await refreshContent()
  } catch (error) {
    actionError.value = apiMessage(error, '删除失败，请稍后重试')
    removingId.value = null
  }
}

useHead({ title: computed(() => '内容管理 · 管理后台 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <div class="flex flex-col gap-6">
      <header class="relative overflow-hidden rounded-xl border border-border bg-surface p-6 md:p-8">
        <div class="mesh-bg dot-pattern pointer-events-none absolute inset-0 -z-10 rounded-xl opacity-70" aria-hidden="true" />
        <p class="inline-flex items-center gap-2 text-caption font-medium uppercase tracking-wide text-accent">
          <BaseIcon name="shield" size="sm" />
          管理后台 · 内容管理
        </p>
        <h1 class="mt-2 font-serif text-h1 text-ink">内容管理</h1>
        <p class="mt-2 max-w-prose text-body text-ink-soft">
          审核并删除帖子、评论、日记、资料与项目作品；删除前需二次确认，删除后前台不再显示。
        </p>
        <div class="mt-4 flex flex-wrap items-center gap-2">
          <BaseButton variant="secondary" size="sm" to="/admin">
            <BaseIcon name="arrow-left" size="sm" />
            返回管理后台
          </BaseButton>
          <BaseTag>{{ auth.user.value?.role === 'owner' ? '当前身份：站长' : '当前身份：管理员' }}</BaseTag>
        </div>
      </header>

      <form class="flex flex-wrap items-end gap-3" role="search" @submit.prevent="submitSearch">
        <div class="min-w-0 flex-1 sm:max-w-sm">
          <label for="admin-content-search" class="text-small font-medium text-ink">搜索{{ ADMIN_CONTENT_TAB_LABELS[activeTab] }}</label>
          <input
            id="admin-content-search"
            v-model="searchInput"
            type="search"
            name="q"
            maxlength="60"
            :placeholder="'标题、正文等关键词'"
            class="mt-2 min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
          >
        </div>
        <BaseButton type="submit" size="md">搜索</BaseButton>
        <BaseButton v-if="query.q" variant="secondary" size="md" @click="resetSearch">清除</BaseButton>
      </form>

      <div
        role="tablist"
        aria-label="内容类型"
        aria-orientation="horizontal"
        class="flex flex-wrap items-center gap-2"
      >
        <button
          v-for="(tab, index) in tabs"
          :id="'admin-content-tab-' + tab"
          :key="tab"
          :ref="(el) => { tabButtons[index] = el as HTMLButtonElement }"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab"
          :aria-controls="'admin-content-panel'"
          :tabindex="activeTab === tab ? 0 : -1"
          class="inline-flex min-h-touch items-center gap-2 rounded-pill px-4 text-small font-medium transition-colors focus-visible:outline-none focus-visible:shadow-focus"
          :class="activeTab === tab ? 'bg-accent text-on-accent' : 'bg-surface text-ink-soft hover:bg-accent-soft hover:text-ink'"
          @click="selectTab(tab)"
          @keydown="onTabKeydown($event, index)"
        >
          {{ ADMIN_CONTENT_TAB_LABELS[tab] }}
        </button>
      </div>

      <section
        id="admin-content-panel"
        role="tabpanel"
        :aria-labelledby="'admin-content-tab-' + activeTab"
        class="flex flex-col gap-4"
      >
        <p class="text-small text-ink-soft">{{ ADMIN_CONTENT_TAB_HINTS[activeTab] }}</p>

        <p v-if="actionError" role="alert" class="rounded-md border border-danger px-4 py-2 text-small text-danger">{{ actionError }}</p>
        <p v-if="actionNotice" role="status" class="rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ actionNotice }}</p>

        <ErrorState v-if="pageState === 'error'" preset="E-1" heading="内容管理" @retry="retry" />

        <div v-else-if="pageState === 'loading'" role="status" aria-busy="true">
          <span class="sr-only">加载中</span>
          <div class="space-y-4" aria-hidden="true">
            <SkeletonCard v-for="n in 4" :key="n" :media="false" :rows="3" />
          </div>
        </div>

        <template v-else-if="pageState === 'empty'">
          <h2 class="sr-only">{{ ADMIN_CONTENT_TAB_LABELS[activeTab] }}列表</h2>
          <EmptyState
            variant="sheet"
            :title="query.q ? '没有匹配的' + ADMIN_CONTENT_TAB_LABELS[activeTab] : '还没有' + ADMIN_CONTENT_TAB_LABELS[activeTab]"
            :description="query.q ? '换个关键词再试试。' : '新内容发布后会出现在这里。'"
          />
        </template>

        <template v-else>
          <h2 class="sr-only">{{ ADMIN_CONTENT_TAB_LABELS[activeTab] }}列表</h2>
          <p class="text-small text-ink-soft" role="status">共 {{ contentData?.total ?? 0 }} 条{{ ADMIN_CONTENT_TAB_LABELS[activeTab] }} · 第 {{ contentData?.page ?? query.page }} / {{ totalPages }} 页</p>
          <ul class="grid gap-4 lg:grid-cols-2">
            <AdminContentRow
              v-for="item in items"
              :key="item.type + '-' + item.id"
              :item="item"
              :pending="removingId === item.id"
              @remove="removeContent"
            />
          </ul>
          <nav v-if="totalPages > 1" class="flex flex-wrap items-center justify-center gap-3" aria-label="分页">
            <BaseButton variant="secondary" size="sm" :disabled="query.page <= 1" @click="go(query.page - 1)">上一页</BaseButton>
            <span class="tabular text-small text-ink-soft">第 {{ contentData?.page ?? query.page }} / {{ totalPages }} 页</span>
            <BaseButton variant="secondary" size="sm" :disabled="!contentData?.hasMore" @click="go(query.page + 1)">下一页</BaseButton>
          </nav>
        </template>
      </section>
    </div>
  </BaseContainer>
</template>
