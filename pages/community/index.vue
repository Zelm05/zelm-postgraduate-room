<script setup lang="ts">
// 公共空间（v6 D-044）：tab 收敛为 最新 / 最热 / 公开内容 / 我的；每页 10 条真页码翻页（?tab=&page=）
// 最新 = created_at DESC、最热 = like_count + comment_count DESC；站长置顶（pinned）恒排最前，由服务端排序
import type { PostListItem, PublicFeedItem, PublicFeedPage } from '~/types/content'
import { isPostTabKey, POST_PAGE_SIZE, PUBLIC_FEED_PAGE_SIZE, PUBLIC_FEED_TAB, type PostTabKey } from '~/constants/community'
import { openAuthDialog } from '~/composables/useAuthDialog'
import { BRAND_NAME } from '~/constants/site-config'
import { normalizeKeyword } from '~/utils/search'

interface PostsPage { items: PostListItem[]; page: number; pageSize: number; total: number; hasMore: boolean }
interface FeedListPage { items: PublicFeedItem[]; page: number; pageSize: number; total: number; hasMore: boolean }

const route = useRoute()
const router = useRouter()
const requestFetch = useRequestFetch()
const user = useAuthUser()
const config = useSiteConfig()

const loggedIn = computed(() => !!user.value)
function openNewPost() {
  if (loggedIn.value) navigateTo('/community/new')
  else openAuthDialog('login', '/community/new')
}

function queryValue(key: string): string | undefined {
  const raw = route.query[key]
  const v = Array.isArray(raw) ? raw[0] : raw
  return typeof v === 'string' ? v : undefined
}

const activeTab = computed<PostTabKey>(() => {
  const raw = queryValue('tab')
  return isPostTabKey(raw) ? raw : 'latest'
})
const currentPage = computed<number>(() => {
  const n = Number(queryValue('page') ?? '1')
  return Number.isFinite(n) && n >= 1 ? Math.trunc(n) : 1
})
const searchTerm = computed<string>(() => normalizeKeyword(queryValue('q')) ?? '')
const searchInput = ref(searchTerm.value)
watch(searchTerm, (value) => {
  if (value !== searchInput.value.trim()) searchInput.value = value
})
let searchTimer: ReturnType<typeof setTimeout> | null = null
function applySearch() {
  if (searchTimer) { clearTimeout(searchTimer); searchTimer = null }
  const next = normalizeKeyword(searchInput.value) ?? ''
  if (next === searchTerm.value) return
  router.replace({
    query: {
      ...route.query,
      q: next || undefined,
      tab: activeTab.value === 'latest' ? undefined : activeTab.value,
      page: undefined,
    },
  })
}
function onSearchInput() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(applySearch, 300)
}
function clearSearch() {
  searchInput.value = ''
  applySearch()
}
onBeforeUnmount(() => { if (searchTimer) clearTimeout(searchTimer) })
const isFeedTab = computed(() => activeTab.value === PUBLIC_FEED_TAB)
const needsLogin = computed(() => activeTab.value === 'mine' && !loggedIn.value)
const listHeading = computed(() => {
  if (isFeedTab.value) return '公开内容列表'
  if (activeTab.value === 'mine') return '我的帖子'
  return activeTab.value === 'hot' ? '最热帖子' : '最新帖子'
})

const emptyPage = (): PostsPage => ({ items: [], page: 1, pageSize: POST_PAGE_SIZE, total: 0, hasMore: false })
const emptyFeedPage = (): FeedListPage => ({ items: [], page: 1, pageSize: PUBLIC_FEED_PAGE_SIZE, total: 0, hasMore: false })

async function fetchPosts(tab: PostTabKey, page: number): Promise<PostsPage> {
  if (tab === PUBLIC_FEED_TAB) return emptyPage()
  if (tab === 'mine' && !loggedIn.value) return emptyPage()
  const res = await requestFetch<{ data: PostsPage }>('/api/posts', {
    query: { tab, page, pageSize: POST_PAGE_SIZE, ...(searchTerm.value ? { q: searchTerm.value } : {}) },
  })
  return res.data
}

async function fetchFeed(page: number): Promise<FeedListPage> {
  const res = await requestFetch<{ data: PublicFeedPage }>('/api/public-feed', {
    query: { page, pageSize: PUBLIC_FEED_PAGE_SIZE, ...(searchTerm.value ? { q: searchTerm.value } : {}) },
  })
  return res.data
}

// key 含 tab / page / 登录态：切 tab、翻页或登录态变化都会重新取数
const listAsync = useAsyncData<PostsPage | FeedListPage>(
  () => 'community-posts-' + activeTab.value + '-' + currentPage.value + '-' + searchTerm.value + '-' + (loggedIn.value ? 'u' : 'g'),
  () => (isFeedTab.value ? fetchFeed(currentPage.value) : fetchPosts(activeTab.value, currentPage.value)),
  { default: emptyPage },
)

if (import.meta.server) await listAsync

const { data: listData, status: listStatus, error: listError, refresh: refreshList } = listAsync

const items = computed<Array<PostListItem | PublicFeedItem>>(() => listData.value?.items ?? [])
const total = computed(() => listData.value?.total ?? 0)
const pageSize = computed(() => listData.value?.pageSize ?? (isFeedTab.value ? PUBLIC_FEED_PAGE_SIZE : POST_PAGE_SIZE))
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / Math.max(1, pageSize.value))))

const listState = computed<'error' | 'login' | 'empty' | 'loading' | 'ready'>(() => {
  if (listError.value) return 'error'
  if (needsLogin.value) return 'login'
  if (listStatus.value === 'pending') return 'loading'
  if (!items.value.length) return 'empty'
  return 'ready'
})

// 页码条：1 ... 当前页窗口 ... 末页（页数多时折叠中间）
const pageNumbers = computed<Array<number | 'gap'>>(() => {
  const last = totalPages.value
  const cur = Math.min(Math.max(1, currentPage.value), last)
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1)
  const nums = new Set<number>([1, last, cur, cur - 1, cur + 1])
  const sorted = Array.from(nums).filter((n) => n >= 1 && n <= last).sort((a, b) => a - b)
  const out: Array<number | 'gap'> = []
  for (let i = 0; i < sorted.length; i++) {
    const n = sorted[i]!
    if (i > 0 && n - sorted[i - 1]! > 1) out.push('gap')
    out.push(n)
  }
  return out
})

function goPage(page: number) {
  const target = Math.min(Math.max(1, page), totalPages.value)
  if (target === currentPage.value) return
  router.replace({ query: { ...route.query, tab: activeTab.value, page: target > 1 ? String(target) : undefined } })
}

function selectTab(tab: PostTabKey) {
  if (tab === activeTab.value) return
  router.replace({ query: { ...route.query, tab: tab === 'latest' ? undefined : tab, page: undefined } })
}

function retryList() {
  listError.value = null
  refreshList()
}

function feedKey(item: PostListItem | PublicFeedItem): string {
  return 'kind' in item ? item.kind + '-' + item.id : 'post-' + item.id
}

useHead({ title: computed(() => '公共空间 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <h1 class="sr-only">公共空间</h1>
    <div class="flex flex-wrap items-center justify-between gap-4">
      <PostTabBar :model-value="activeTab" @update:model-value="selectTab" />
      <BaseButton variant="primary" @click="openNewPost">
        <BaseIcon name="plus" size="sm" />
        发帖
      </BaseButton>
    </div>

    <form role="search" class="mt-4 flex flex-wrap items-center gap-2" @submit.prevent="applySearch">
      <label for="community-search" class="sr-only">搜索帖子</label>
      <input
        id="community-search"
        v-model="searchInput"
        type="search"
        name="q"
        autocomplete="off"
        maxlength="60"
        placeholder="搜索帖子标题、正文或标签"
        class="min-h-touch min-w-0 flex-1 rounded-md border border-border-strong bg-input-bg px-3 py-2 text-small text-ink focus-visible:outline-none focus-visible:shadow-focus sm:max-w-md"
        @input="onSearchInput"
      >
      <BaseButton variant="secondary" size="sm" type="submit">搜索</BaseButton>
      <BaseButton v-if="searchTerm" variant="ghost" size="sm" @click="clearSearch">清空</BaseButton>
    </form>

    <section id="post-list-panel" role="tabpanel" :aria-labelledby="'post-tab-' + activeTab" class="mt-6" aria-live="polite">
      <ErrorState v-if="listState === 'error'" preset="E-1" @retry="retryList" />

      <template v-else-if="listState === 'login'">
        <EmptyState
          preset="C-1"
          description="登录后可以查看自己的帖子。"
          action-label="登录查看"
          @action="openAuthDialog('login', '/community?tab=' + activeTab)"
        />
      </template>

      <template v-else-if="listState === 'loading'">
        <h2 class="sr-only">{{ listHeading }}</h2>
        <SkeletonPostList />
      </template>

      <EmptyState
        v-else-if="listState === 'empty'"
        preset="C-1"
        :description="searchTerm ? (isFeedTab ? '没有匹配关键词的公开内容。' : '没有匹配关键词的帖子。') : (isFeedTab ? '同学们把日记、资料或项目作品设为公开后会出现在这里。' : activeTab === 'mine' ? '你还没有发过帖子，来发第一帖吧。' : '来发第一帖吧。')"
        :action-label="searchTerm ? '' : (isFeedTab ? '' : '发帖')"
        @action="openNewPost"
      />

      <template v-else>
        <h2 class="sr-only">{{ listHeading }}</h2>
        <ul class="space-y-4">
          <li v-for="item in items" :key="feedKey(item)">
            <template v-if="'kind' in item">
              <DiaryCard v-if="item.kind === 'diary'" :diary="item.diary" :weather="config['weather']" :heading-level="3" />
              <WorkCard v-else-if="item.kind === 'work'" :work="item.work" :heading-level="3" />
              <ResourceList
                v-else
                :resources="[item.resource]"
                :subjects="config['resources.subjects']"
                :heading-level="3"
              />
            </template>
            <PostCard v-else :post="item" :heading-level="3" />
          </li>
        </ul>

        <nav v-if="totalPages > 1" class="mt-6 flex flex-wrap items-center justify-center gap-2" aria-label="分页">
          <BaseButton variant="secondary" size="sm" :disabled="currentPage <= 1" @click="goPage(currentPage - 1)">上一页</BaseButton>
          <template v-for="(n, idx) in pageNumbers" :key="'pg-' + idx">
            <span v-if="n === 'gap'" class="px-1 text-caption text-ink-faint" aria-hidden="true">…</span>
            <button
              v-else
              type="button"
              class="inline-flex min-h-touch min-w-touch items-center justify-center rounded-pill px-3 text-small font-medium tabular transition-colors focus-visible:outline-none focus-visible:shadow-focus"
              :class="n === currentPage ? 'bg-accent text-on-accent' : 'bg-surface text-ink-soft hover:bg-accent-soft hover:text-ink'"
              :aria-current="n === currentPage ? 'page' : undefined"
              :aria-label="'第 ' + n + ' 页'"
              @click="goPage(n)"
            >{{ n }}</button>
          </template>
          <BaseButton variant="secondary" size="sm" :disabled="currentPage >= totalPages" @click="goPage(currentPage + 1)">下一页</BaseButton>
          <span class="w-full text-center text-caption text-ink-faint tabular">第 {{ currentPage }} / {{ totalPages }} 页 · 共 {{ total }} 条</span>
        </nav>
      </template>
    </section>
  </BaseContainer>
</template>