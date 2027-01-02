<script setup lang="ts">
// 我的主页（IA v2 §4.8 / D-032）：登录；展示自己的公开资料 + 学习数据 + 动态入口（数据来自 GET /api/users/:id 白名单投影）
import type { PublicUserProfile } from '~/types/content'
import { ROUTES, userProfilePath } from '~/constants/routes'
import { BRAND_NAME } from '~/constants/site-config'

definePageMeta({
  middleware: 'auth',
  requiresAuth: true,
})

const user = useAuthUser()
const requestFetch = useRequestFetch()

const profileAsync = useAsyncData<{ ok: boolean; profile: PublicUserProfile | null }>(
  () => 'me-profile-' + (user.value?.id ?? 0),
  async () => {
    if (!user.value) return { ok: false, profile: null }
    try {
      const res = await requestFetch<{ data: PublicUserProfile }>('/api/users/' + user.value.id)
      return { ok: true, profile: res.data }
    } catch {
      return { ok: false, profile: null }
    }
  },
  { default: () => ({ ok: false, profile: null }) },
)

if (import.meta.server) await profileAsync

const { data: profileData, status: profileStatus, error: profileError, refresh: refreshProfile } = profileAsync
const profile = computed(() => (profileData.value.ok ? profileData.value.profile : null))
const pageState = computed<'error' | 'loading' | 'ready'>(() => {
  if (profileError.value) return 'error'
  if (profileStatus.value === 'pending') return 'loading'
  return profile.value ? 'ready' : 'error'
})

const entries = computed(() => [
  { key: 'posts', title: '我的动态', description: '看看我发布过的帖子', to: ROUTES.community + '?tab=mine', icon: 'file-text' },
  { key: 'badges', title: '勋章墙', description: '已获得的勋章与获得条件', to: '/me/badges', icon: 'award' },
  { key: 'favorites', title: '我的收藏', description: '收藏过的帖子列表', to: ROUTES.meFavorites, icon: 'bookmark' },
  { key: 'settings', title: '编辑资料', description: '修改昵称、签名与简介', to: ROUTES.settings, icon: 'edit' },
] as const)

function retryProfile() {
  profileError.value = null
  refreshProfile()
}

useHead({ title: computed(() => (profile.value?.nickname || '我的主页') + ' · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <div class="flex flex-col gap-6">
      <ErrorState v-if="pageState === 'error'" preset="E-1" heading="我的主页" @retry="retryProfile" />

      <template v-else-if="pageState === 'loading'">
        <h1 class="sr-only">我的主页</h1>
        <div role="status" aria-busy="true">
          <span class="sr-only">加载中</span>
          <div class="space-y-4" aria-hidden="true">
            <SkeletonCard :media="false" :rows="3" />
            <div class="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
              <SkeletonBlock v-for="n in 4" :key="n" rounded="lg" class="h-20" />
            </div>
          </div>
        </div>
      </template>

      <template v-else-if="profile">
        <ProfileHeader :profile="profile" kicker="我的主页">
          <template #actions>
            <BaseButton variant="primary" :to="ROUTES.settings">
              <BaseIcon name="edit" size="sm" />
              编辑资料
            </BaseButton>
            <BaseButton variant="secondary" :to="userProfilePath(profile.id)">
              <BaseIcon name="user" size="sm" />
              查看公开名片
            </BaseButton>
          </template>
        </ProfileHeader>

        <section aria-labelledby="me-stats-heading">
          <h2 id="me-stats-heading" class="sr-only">学习数据</h2>
          <StatsGrid :stats="profile.stats" />
        </section>

        <section aria-labelledby="me-entries-heading">
          <h2 id="me-entries-heading" class="font-serif text-h2 text-ink">我的动态</h2>
          <ul class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <li v-for="entry in entries" :key="entry.key">
              <NuxtLink
                :to="entry.to"
                class="block rounded-lg focus-visible:outline-none focus-visible:shadow-focus"
              >
                <BaseCard interactive class="flex h-full flex-col gap-1 p-4 md:p-5">
                  <span class="inline-flex items-center gap-2 text-small font-medium text-ink">
                    <BaseIcon :name="entry.icon" size="sm" class="text-accent" />
                    {{ entry.title }}
                  </span>
                  <span class="text-caption text-ink-soft">{{ entry.description }}</span>
                </BaseCard>
              </NuxtLink>
            </li>
          </ul>
        </section>
      </template>
    </div>
  </BaseContainer>
</template>
