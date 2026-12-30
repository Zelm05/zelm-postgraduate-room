<script setup lang="ts">
// 全站布局壳（IA.md v3.2 §4.1）：skip-link → AppHeader → main → AppFooter + 全局登录/注册弹窗 AuthDialog（v5 D-043）+ Cookie 告知条 CookieNotice（m14200 E2）；配置读取在 AppHeader/AppFooter 共用 useSiteConfig（同一 key）
// 登录态：resolveAuthUser() 只在服务端首屏经内部请求 GET /api/auth/me 预取并写入 useState（进 SSR payload），
// 并写 auth-resolved 标记；客户端 hydration 直接复用 useState，不再发请求（匿名访问不会在控制台留下 401 记录）
import { computed } from 'vue'
import type { AnnouncementItem } from '~/types/content'
import { canonicalPathWithQuery, isPrivateRobotsPath, ROUTES } from '~/constants/routes'

const route = useRoute()
const isHome = computed(() => route.path === '/')

const siteConfig = await useSiteConfig()
await resolveAuthUser()

// 阶段 6：公告卡挂在首页与公共空间（v4 起曾移除，v10 后公告后台恢复）；useFetch 在 SSR 取数写入 payload，首屏与客户端一致
// 公告为空时不渲染任何东西（AnnouncementBar 自身 v-if + 外层 v-if），不占首页单屏高度
const { data: announcementData } = await useFetch<{ data: { items: AnnouncementItem[] } }>('/api/announcements', {
  default: () => ({ data: { items: [] } }),
})
const announcements = computed(() => announcementData.value?.data?.items ?? [])
const showAnnouncements = computed(() => route.path === ROUTES.home || route.path === ROUTES.community)

// m14200 阶段 C：全站 SEO / 分享 meta 唯一维护点（内容页只保留各自的 useHead({ title })，不重复堆 meta）
// 静态兜底写在 nuxt.config.ts app.head，运行期按后台 site_config 的 site.title / site.description 覆盖
const SEO_SITE_ORIGIN = 'https://luminae.dpdns.org'
const seoTitle = computed(() => siteConfig.value['site.title'] || 'Zelm Postgraduate Room')
const seoDescription = computed(() => siteConfig.value['site.description'] || '')
// 阶段 3：私域页（/admin /settings /me /chat /notifications /tools）不收录；其余页 index, follow
const seoRobots = computed(() => (isPrivateRobotsPath(route.path) ? 'noindex, nofollow' : 'index, follow'))

useSeoMeta({
  title: () => seoTitle.value,
  description: () => seoDescription.value,
  ogSiteName: () => seoTitle.value,
  ogTitle: () => seoTitle.value,
  ogDescription: () => seoDescription.value,
  ogType: 'website',
  ogUrl: SEO_SITE_ORIGIN,
  twitterCard: 'summary',
  twitterTitle: () => seoTitle.value,
  twitterDescription: () => seoDescription.value,
  robots: () => seoRobots.value,
})

useHead({
  link: [{ rel: 'canonical', href: () => SEO_SITE_ORIGIN + canonicalPathWithQuery(route.fullPath) }],
})
</script>

<template>
  <DayCycleBackground />
  <div class="relative z-10 flex min-h-screen flex-col">
    <a
      href="#main-content"
      class="sr-only rounded-pill bg-accent px-4 py-2 text-small text-on-accent focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus-visible:outline-none focus-visible:shadow-focus"
    >
      跳到主要内容
    </a>
    <AppHeader />
    <main
      id="main-content"
      tabindex="-1"
      class="flex-1 focus:outline-none"
      :class="isHome ? 'flex flex-col justify-center py-2 lg:py-3' : 'py-8 lg:py-10'"
    >
      <BaseContainer v-if="showAnnouncements && announcements.length">
        <AnnouncementBar :items="announcements" />
      </BaseContainer>
      <slot />
    </main>
    <AppFooter />
    <AuthDialog />
    <CookieNotice />
  </div>
</template>
