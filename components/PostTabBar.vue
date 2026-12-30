<script setup lang="ts">
// 公共空间 tab 栏（v6 D-044：最新 / 最热 / 公开内容 / 我的）：按钮组 role=tablist + roving tabindex + ←→/Home/End 键盘切换
import { POST_TAB_KEYS, POST_TAB_LABELS, type PostTabKey } from '~/constants/community'

const props = defineProps<{
  modelValue: PostTabKey
}>()

const emit = defineEmits<{ (e: 'update:modelValue', value: PostTabKey): void }>()

const tabs = POST_TAB_KEYS
const buttons = ref<HTMLButtonElement[]>([])

function selectTab(tab: PostTabKey) {
  if (tab !== props.modelValue) emit('update:modelValue', tab)
}

async function onKeydown(event: KeyboardEvent, index: number) {
  let next = -1
  if (event.key === 'ArrowRight') next = (index + 1) % tabs.length
  else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = tabs.length - 1
  if (next < 0) return
  event.preventDefault()
  const tab = tabs[next]!
  selectTab(tab)
  await nextTick()
  buttons.value[next]?.focus()
}

function tabClass(tab: PostTabKey): string {
  const base = 'inline-flex min-h-touch items-center rounded-pill px-4 text-small font-medium transition-colors focus-visible:outline-none focus-visible:shadow-focus'
  return tab === props.modelValue
    ? base + ' bg-accent text-on-accent'
    : base + ' bg-surface text-ink-soft hover:bg-accent-soft hover:text-ink'
}
</script>

<template>
  <div
    role="tablist"
    aria-label="帖子分类"
    aria-orientation="horizontal"
    class="flex flex-wrap gap-2"
  >
    <button
      v-for="(tab, index) in tabs"
      :id="'post-tab-' + tab"
      :key="tab"
      :ref="(el) => { buttons[index] = el as HTMLButtonElement }"
      type="button"
      role="tab"
      :aria-selected="tab === modelValue ? 'true' : 'false'"
      aria-controls="post-list-panel"
      :tabindex="tab === modelValue ? 0 : -1"
      :class="tabClass(tab)"
      @click="selectTab(tab)"
      @keydown="onKeydown($event, index)"
    >
      {{ POST_TAB_LABELS[tab] }}
    </button>
  </div>
</template>
