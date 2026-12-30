<script setup lang="ts">
// 移动端折叠导航（IA.md v6 / D-044）：<xl 显示折叠按钮与面板，直接列出主导航与用户菜单入口（无「更多」标题），Esc 关闭并把焦点还给触发按钮
import { isNavActive, toNavItems, userMenuItems } from '~/constants/nav'

const config = useSiteConfig()
const route = useRoute()
const user = useAuthUser()

const open = ref(false)
const trigger = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)

const items = computed(() => toNavItems(config.value['nav.items']))
const isAdmin = computed(() => user.value?.role === 'owner' || user.value?.role === 'admin')
const accountItems = computed(() => userMenuItems(isAdmin.value))

function close(returnFocus = false) {
  open.value = false
  if (returnFocus) nextTick(() => trigger.value?.focus())
}

function toggle() {
  open.value = !open.value
  if (open.value) nextTick(() => panel.value?.focus())
}

function onKeydown(event: KeyboardEvent) {
  if (open.value && event.key === 'Escape') close(true)
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
watch(() => route.fullPath, () => close())
</script>

<template>
  <div class="inline-flex">
    <button
      ref="trigger"
      type="button"
      class="inline-flex min-h-touch min-w-touch items-center justify-center rounded-pill text-ink-soft transition-colors hover:bg-accent-soft hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
      :aria-label="open ? '关闭导航' : '打开导航'"
      :aria-expanded="open"
      aria-controls="mobile-nav-panel"
      @click="toggle"
    >
      <BaseIcon :name="open ? 'close' : 'menu'" size="sm" />
    </button>

    <div
      v-if="open"
      id="mobile-nav-panel"
      ref="panel"
      tabindex="-1"
      class="absolute left-4 right-4 top-full z-40 mt-2 max-h-screen overflow-y-auto rounded-lg border border-border bg-surface p-3 shadow-lg focus:outline-none md:left-6 md:right-6 xl:hidden"
    >
      <nav aria-label="移动导航">
        <ul class="flex flex-col gap-1">
          <li v-for="item in items" :key="item.key">
            <AppSmartLink
              :to="item.path"
              class="flex min-h-touch items-center rounded-pill px-4 text-small font-medium transition-colors focus-visible:outline-none focus-visible:shadow-focus"
              :class="isNavActive(item.key, route.path) ? 'bg-accent text-on-accent' : 'text-ink-soft hover:bg-accent-soft hover:text-ink'"
              :aria-current="isNavActive(item.key, route.path) ? 'page' : undefined"
              @click="close()"
            >
              {{ item.label }}
            </AppSmartLink>
          </li>
        </ul>
      </nav>

      <div class="mt-3 border-t border-border pt-3">
        <ul class="mt-1 flex flex-col gap-1">
          <li v-for="item in accountItems" :key="item.key">
            <AppSmartLink
              :to="item.path"
              class="flex min-h-touch items-center gap-2 rounded-pill px-4 text-small text-ink-soft transition-colors hover:bg-accent-soft hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
              @click="close()"
            >
              <BaseIcon :name="item.icon" size="sm" />
              {{ item.label }}
            </AppSmartLink>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
