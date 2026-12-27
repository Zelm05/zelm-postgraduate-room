<script setup lang="ts">
// v3 V2（D-037）：内容可见性徽标 —— 草稿 / 仅自己可见 / 已公开（仅作者自己的卡片与详情显示）
const props = defineProps<{
  published: number
  isPublic: number
}>()

const state = computed<'draft' | 'private' | 'public'>(() => {
  if (props.published !== 1) return 'draft'
  return props.isPublic === 1 ? 'public' : 'private'
})

const label = computed(() => (state.value === 'draft' ? '草稿' : state.value === 'private' ? '仅自己可见' : '已公开'))
const toneClass = computed(() => {
  if (state.value === 'public') return 'bg-accent-soft text-ink'
  if (state.value === 'private') return 'bg-surface-muted text-ink-soft'
  return 'border border-border-strong text-ink-soft'
})
</script>

<template>
  <span
    class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-caption"
    :class="toneClass"
    :data-visibility="state"
  >
    <BaseIcon v-if="state !== 'public'" :name="state === 'private' ? 'lock' : 'file-text'" size="sm" />
    {{ label }}
  </span>
</template>
