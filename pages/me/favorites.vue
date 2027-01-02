<script setup lang="ts">
// F4（D-055）：我的收藏列表（登录；GET /api/me/favorites 分页）
import { BRAND_NAME } from '~/constants/site-config'
import { formatDateTime, toDateTimeAttr } from '~/utils/format'

definePageMeta({ middleware: 'auth', requiresAuth: true })

const requestFetch = useRequestFetch()
const user = useAuthUser()
const route = useRoute()
const pageSize = 12
const page = computed(() => {
  const n = Number(route.query.page ?? 1)
  return Number.isSafeInteger(n) && n >= 1 ? Math.min(n, 100000) : 1
})

const favoritesAsync = useAsyncData(
  () => 'me-favorites-' + page.value,
  async () => {
    if (!user.value) return { items: [], total: 0, hasMore: false }
    const res = await requestFetch<{ data: { items: Array<{ id: number; title: string; excerpt: string; author_nickname: string; like_count: number; comment_count: number; created_at: string; favorited_at: string }>; total: number; hasMore: boolean } }>(
      '/api/me/favorites?page=' + page.value + '&pageSize=' + pageSize,
    )
    return res.data
  },
  { default: () => ({ items: [], total: 0, hasMore: false }) },
)
if (import.meta.server && user.value) await favoritesAsync
const { data, status, error, refresh } = favoritesAsync

function goPage(n: number) {
  navigateTo({ path: '/me/favorites', query: n > 1 ? { page: n } : {} })
}

useHead({ title: computed(() => '我的收藏 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <h1 class="font-serif text-h1 text-ink">我的收藏</h1>
    <p class="mt-2 text-small text-ink-soft">共 <span class="tabular">{{ data.total }}</span> 条收藏的帖子</p>

    <ErrorState v-if="error" preset="E-1" @retry="refresh()" />
    <div v-else-if="status === 'pending'" role="status" aria-busy="true">
      <span class="sr-only">加载中</span>
      <SkeletonCard v-for="n in 3" :key="n" :media="false" class="mt-4" />
    </div>
    <EmptyState v-else-if="!data.items.length" title="还没有收藏的帖子" description="在公共空间点赞收藏感兴趣的帖子后，会出现在这里。" />
    <ul v-else class="mt-4 flex flex-col gap-3">
      <li v-for="item in data.items" :key="item.id">
        <BaseCard interactive class="p-4 md:p-5">
          <h2 class="font-serif text-h3 text-ink">
            <NuxtLink :to="'/community/' + item.id" class="rounded-sm hover:text-accent focus-visible:outline-none focus-visible:shadow-focus">{{ item.title }}</NuxtLink>
          </h2>
          <p v-if="item.excerpt" class="mt-1 line-clamp-2 text-small text-ink-soft">{{ item.excerpt }}</p>
          <p class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-faint">
            <span>作者：{{ item.author_nickname }}</span>
            <span>点赞 <span class="tabular">{{ item.like_count }}</span> · 评论 <span class="tabular">{{ item.comment_count }}</span></span>
            <time :datetime="toDateTimeAttr(item.favorited_at)">收藏于 {{ formatDateTime(item.favorited_at) }}</time>
          </p>
        </BaseCard>
      </li>
    </ul>

    <nav v-if="data.total > pageSize" aria-label="收藏分页" class="mt-6 flex flex-wrap items-center justify-center gap-2">
      <BaseButton variant="secondary" size="sm" :disabled="page <= 1" @click="goPage(page - 1)">上一页</BaseButton>
      <span class="tabular text-small text-ink-soft" aria-current="page">第 {{ page }} / {{ Math.ceil(data.total / pageSize) }} 页</span>
      <BaseButton variant="secondary" size="sm" :disabled="!data.hasMore" @click="goPage(page + 1)">下一页</BaseButton>
    </nav>
  </BaseContainer>
</template>
