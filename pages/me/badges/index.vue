<script setup lang="ts">
// 勋章墙（IA v2 §4.12 / Q3 / D-032）：登录；GET /api/me/badges 列出全部 9 枚勋章（seed 数据）：
// 已获得高亮 + 获得时间；未获得灰色锁定 + 获得条件文案。不新增表。
import type { BadgeItem } from '~/types/content'
import { BRAND_NAME } from '~/constants/site-config'

definePageMeta({
  middleware: 'auth',
  requiresAuth: true,
})

const requestFetch = useRequestFetch()
const user = useAuthUser()

const badgesAsync = useAsyncData<BadgeItem[]>(
  () => 'me-badges-' + (user.value?.id ?? 0),
  async () => {
    if (!user.value) return []
    const res = await requestFetch<{ data: { items: BadgeItem[] } }>('/api/me/badges')
    return res.data.items
  },
  { default: (): BadgeItem[] => [] },
)

if (import.meta.server && user.value) await badgesAsync

const { data: badgeData, status: badgeStatus, error: badgeError, refresh: refreshBadges } = badgesAsync
const badges = computed(() => badgeData.value ?? [])
const earnedCount = computed(() => badges.value.filter((b) => b.earned).length)
const totalCount = computed(() => badges.value.length)

const pageState = computed<'error' | 'loading' | 'empty' | 'ready'>(() => {
  if (badgeError.value) return 'error'
  if (badgeStatus.value === 'pending') return 'loading'
  if (!badges.value.length) return 'empty'
  return 'ready'
})

function retryPage() {
  badgeError.value = null
  refreshBadges()
}

useHead({ title: computed(() => '勋章墙 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <div class="flex flex-col gap-6">
      <header class="relative overflow-hidden rounded-xl border border-border bg-surface p-6 md:p-8">
        <div class="mesh-bg dot-pattern pointer-events-none absolute inset-0 -z-10 rounded-xl opacity-70" aria-hidden="true" />
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 class="font-serif text-h1 text-ink">勋章墙</h1>
            <p class="mt-2 max-w-prose text-body text-ink-soft">每一枚勋章，都是考研路上留下的印记。</p>
          </div>
          <span
            class="tabular inline-flex min-h-touch items-center gap-2 rounded-pill border border-border bg-surface px-4 text-small font-medium text-ink"
            :aria-label="'已获得 ' + earnedCount + ' / ' + totalCount + ' 枚勋章'"
          >
            <BaseIcon name="award" size="sm" class="text-accent" />
            {{ earnedCount }} / {{ totalCount }}
          </span>
        </div>
      </header>

      <section aria-label="勋章列表">
        <ErrorState v-if="pageState === 'error'" preset="E-1" @retry="retryPage" />

        <template v-else-if="pageState === 'loading'">
          <div role="status" aria-busy="true">
            <span class="sr-only">勋章加载中</span>
            <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
              <SkeletonCard v-for="n in 6" :key="n" :media="false" :rows="3" />
            </div>
          </div>
        </template>

        <div v-else-if="pageState === 'empty'">
          <EmptyState preset="B-1" />
        </div>

        <template v-else>
          <h2 class="sr-only">全部勋章（{{ totalCount }} 枚，已获得 {{ earnedCount }} 枚）</h2>
          <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <BadgeCard v-for="badge in badges" :key="badge.id" :badge="badge" />
          </ul>
        </template>
      </section>
    </div>
  </BaseContainer>
</template>
