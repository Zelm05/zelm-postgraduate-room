<script setup lang="ts">
// 纸感卡片（DESIGN_SYSTEM §7.1）：纸底 + 细边框 + 贴纸阴影；内边距由使用方按 4/6 档给
withDefaults(defineProps<{
  as?: string
  interactive?: boolean
}>(), {
  as: 'div',
  interactive: false,
})
</script>

<template>
  <component
    :is="as"
    class="rounded-lg border border-border bg-surface shadow-sm"
    :class="interactive ? 'transition-[box-shadow,border-color] duration-200 ease-out hover:shadow-md hover:border-border-strong motion-reduce:transition-none' : ''"
  >
    <slot />
  </component>
</template>
