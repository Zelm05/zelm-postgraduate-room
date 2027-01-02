<script setup lang="ts">
// 标题（DESIGN_SYSTEM §7.1）：level 决定语义标签，size 决定字号档；默认成对（1→h1 / 2→h2 / 其余→h3）
const props = withDefaults(defineProps<{
  level?: 1 | 2 | 3 | 4 | 5 | 6
  size?: 'display' | 'h1' | 'h2' | 'h3'
}>(), {
  level: 2,
})

const SIZE_CLASS: Record<'display' | 'h1' | 'h2' | 'h3', string> = {
  display: 'text-display font-semibold text-balance',
  h1: 'text-h1 font-semibold text-balance',
  h2: 'text-h2 font-semibold text-balance',
  h3: 'text-h3 font-semibold text-balance',
}

const DEFAULT_SIZE: Record<1 | 2 | 3 | 4 | 5 | 6, 'display' | 'h1' | 'h2' | 'h3'> = {
  1: 'h1', 2: 'h2', 3: 'h3', 4: 'h3', 5: 'h3', 6: 'h3',
}

const tag = computed(() => 'h' + props.level)
const sizeClass = computed(() => SIZE_CLASS[props.size ?? DEFAULT_SIZE[props.level]])
</script>

<template>
  <component :is="tag" class="font-serif text-ink" :class="sizeClass">
    <slot />
  </component>
</template>
