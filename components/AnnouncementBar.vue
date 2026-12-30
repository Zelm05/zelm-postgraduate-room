<script setup lang="ts">
// 公告卡（D-034）：首页与公共空间顶部；会话内可关闭；无公告时整体不渲染（不占空白）
import type { AnnouncementItem } from '~/types/content'

const props = withDefaults(defineProps<{ items: AnnouncementItem[]; storageKey?: string }>(), {
  storageKey: 'dsh_announcements_dismissed',
})

// 会话内关闭状态：SSR 首屏与客户端首帧均按未关闭渲染（一致 → 无 hydration mismatch）；
// onMounted 后从 sessionStorage 恢复「本次会话已关闭」状态。
const dismissed = ref(false)

// 会话内关闭标记：页面先挂载、公告后到达（onMounted 异步取数），
// 因此 items 变化后要再次核对——否则关闭过的公告在 SPA 跳转后会重新出现。
function syncDismissed() {
  if (!props.items.length) return
  try {
    const raw = sessionStorage.getItem(props.storageKey)
    const ids = raw ? (JSON.parse(raw) as unknown) : []
    if (
      Array.isArray(ids)
      && ids.length
      && props.items.every((a) => ids.includes(a.id))
    ) {
      dismissed.value = true
    }
  } catch {
    // sessionStorage 不可用或内容损坏：按未关闭处理
  }
}

onMounted(syncDismissed)
watch(() => props.items, syncDismissed)

const visible = computed(() => !dismissed.value && props.items.length > 0)
const ordered = computed(() => [...props.items].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.id - a.id))

function dismiss() {
  dismissed.value = true
  try {
    sessionStorage.setItem(props.storageKey, JSON.stringify(props.items.map((a) => a.id)))
  } catch {
    // 忽略存储失败：仅本次页面内关闭
  }
}
</script>

<template>
  <section
    v-if="visible"
    class="relative mb-6 overflow-hidden rounded-xl border border-accent/60 bg-accent-soft px-4 py-3 md:px-5"
    aria-label="站点公告"
  >
    <ul class="space-y-2">
      <li v-for="item in ordered" :key="item.id" class="flex items-start gap-3">
        <BaseIcon name="bell" size="sm" class="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
        <div class="min-w-0 flex-1">
          <p class="flex flex-wrap items-center gap-2 text-small font-medium text-ink">
            <span>{{ item.title }}</span>
            <span
              v-if="item.pinned"
              class="inline-flex items-center rounded-sm bg-accent px-2 py-0.5 text-caption font-medium text-on-accent"
            >置顶</span>
          </p>
          <p class="mt-1 break-words text-small text-ink-soft">{{ item.content }}</p>
        </div>
      </li>
    </ul>
    <div class="mt-2 flex justify-end">
      <button
        type="button"
        class="inline-flex min-h-touch min-w-touch items-center justify-center gap-1 rounded-pill px-3 text-small text-ink-soft transition-colors hover:bg-accent-soft focus-visible:outline-none focus-visible:shadow-focus"
        aria-label="关闭公告"
        @click="dismiss"
      >
        <BaseIcon name="close" size="sm" aria-hidden="true" />
        关闭
      </button>
    </div>
  </section>
</template>
