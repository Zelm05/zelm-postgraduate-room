<script setup lang="ts">
// 用户菜单（IA.md v6 §2.3 / D-044）：未登录显示「登录」胶囊；已登录显示头像胶囊 + 昵称，下拉入口来自 userMenuItems（通知/我的/设置/管理后台[admin+]）+ 退出登录
import { ROUTES } from '~/constants/routes'
import { openAuthDialog } from '~/composables/useAuthDialog'
import { userMenuItems } from '~/constants/nav'

const user = useAuthUser()
const route = useRoute()

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const button = ref<HTMLButtonElement | null>(null)

const isAdmin = computed(() => user.value?.role === 'owner' || user.value?.role === 'admin')
const menuItems = computed(() => userMenuItems(isAdmin.value))

function close(returnFocus = false) {
  open.value = false
  if (returnFocus) nextTick(() => button.value?.focus())
}

function onDocumentClick(event: MouseEvent) {
  if (open.value && root.value && !root.value.contains(event.target as Node)) close()
}

onMounted(() => document.addEventListener('click', onDocumentClick, true))
onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick, true))
watch(() => route.fullPath, () => close())

const loggingOut = ref(false)
const { logout: authLogout } = useAuth()
async function logout() {
  if (loggingOut.value) return
  loggingOut.value = true
  try {
    await authLogout()
  } finally {
    loggingOut.value = false
    close()
    await navigateTo(ROUTES.home)
  }
}
</script>

<template>
  <button
    v-if="!user"
    type="button"
    @click="openAuthDialog('login')"
    class="inline-flex min-h-touch items-center rounded-pill bg-accent px-4 text-small font-medium text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:shadow-focus"
  >
    登录
  </button>

  <div v-else ref="root" class="relative">
    <button
      ref="button"
      type="button"
      aria-haspopup="true"
      :aria-expanded="open"
      aria-controls="user-menu-panel"
      class="inline-flex min-h-touch items-center gap-2 rounded-pill border border-border-glass/20 bg-surface pl-1 pr-2 text-small font-medium text-ink transition-colors hover:bg-accent-soft focus-visible:outline-none focus-visible:shadow-focus lg:pr-3"
      @click="open = !open"
      @keydown.esc.stop="close(true)"
    >
      <BaseAvatar :name="user.nickname" :src="user.avatar_url" size="sm" />
      <span class="hidden max-w-prose truncate xl:inline">{{ user.nickname }}</span>
      <BaseIcon name="chevron-down" size="sm" class="text-ink-faint" />
    </button>

    <ul
      v-if="open"
      id="user-menu-panel"
      aria-label="用户菜单"
      class="absolute right-0 top-full z-40 mt-2 whitespace-nowrap rounded-lg border border-border-glass/20 bg-surface/95 p-2 text-small shadow-lg backdrop-blur-sm"
    >
      <li v-for="item in menuItems" :key="item.key">
        <AppSmartLink
          :to="item.path"
          class="flex items-center gap-2 rounded-md px-3 py-2 text-ink-soft hover:bg-accent-soft hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
          @click="close()"
        >
          <BaseIcon :name="item.icon" size="sm" />
          {{ item.label }}
        </AppSmartLink>
      </li>
      <li class="mt-1 border-t border-border pt-1">
        <button
          type="button"
          class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-danger hover:bg-accent-soft focus-visible:outline-none focus-visible:shadow-focus"
          :disabled="loggingOut"
          @click="logout"
        >
          <BaseIcon name="arrow-left" size="sm" />
          {{ loggingOut ? '退出中…' : '退出登录' }}
        </button>
      </li>
    </ul>
  </div>
</template>
