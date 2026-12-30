<script setup lang="ts">
// 顶部居中半透明胶囊导航（IA.md v6 / D-044）：Logo 字标 zelm + 7 主导航 + 用户菜单 + 移动端折叠
// 右侧只保留 AppUserMenu 与 AppMobileNav（更多下拉、全屏按钮、主题月亮已移除，入口收进用户菜单/移动端菜单）
// 阶段 4：主导航/移动端折叠断点下放为 lg（1024）——7 项从 1024px 起显示
import { ROUTES } from '~/constants/routes'
import { isNavActive, toNavItems } from '~/constants/nav'
import { formatUnreadBadge, unreadAriaLabel } from '~/utils/notifications'

const config = useSiteConfig()
const route = useRoute()

const items = computed(() => toNavItems(config.value['nav.items']))

// 阶段 7（m15398）：通知入口铃铛 + 未读数徽章；5s 轮询（document.hidden 暂停、登录态变化启停、卸载清理），未登录不请求
const user = useAuthUser()
const { unreadCount } = useNotificationUnreadPolling()
const badge = computed(() => formatUnreadBadge(unreadCount.value))
const notifLabel = computed(() => unreadAriaLabel(unreadCount.value))
const hasUnread = computed(() => badge.value.length > 0)
</script>

<template>
  <header class="sticky top-0 z-30 px-4 pt-3 md:px-6 lg:px-8">
    <div class="glass-pill mx-auto grid min-h-nav-pill w-fit max-w-wide grid-cols-[1fr_auto_1fr] items-center gap-2 pl-4 pr-2">
      <AppSmartLink
        :to="ROUTES.home"
        class="flex shrink-0 justify-self-start items-center gap-1 rounded-pill font-serif-latin text-h3 font-semibold tracking-[-0.02em] text-ink focus-visible:outline-none focus-visible:shadow-focus"
      >
        <span aria-label="Zelm Postgraduate Room">zelm</span>
      </AppSmartLink>

      <nav aria-label="主导航" class="hidden justify-self-center justify-center lg:flex">
        <ul class="flex items-center gap-1">
          <li v-for="item in items" :key="item.key">
            <AppNavItem :item="item" :active="isNavActive(item.key, route.path)" />
          </li>
        </ul>
      </nav>

      <div class="flex justify-self-end items-center gap-1">
        <AppSmartLink
          v-if="user"
          :to="ROUTES.notifications"
          :aria-label="notifLabel"
          class="relative inline-flex min-h-touch min-w-touch items-center justify-center rounded-pill text-ink-soft transition-colors hover:bg-accent-soft hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
        >
          <BaseIcon name="bell" size="md" />
          <span
            v-if="hasUnread"
            class="tabular absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-pill bg-danger px-1 text-caption font-semibold leading-5 text-on-accent"
            aria-hidden="true"
          >{{ badge }}</span>
        </AppSmartLink>
        <AppUserMenu />
        <AppMobileNav class="lg:hidden" />
      </div>
    </div>
  </header>
</template>
