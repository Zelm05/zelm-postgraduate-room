<script setup lang="ts">
// 头像（DESIGN_SYSTEM §2.9）：图或首字占位，圆形，尺寸 token；不生成图片
const props = withDefaults(defineProps<{
  name: string
  src?: string
  size?: 'sm' | 'md' | 'lg'
}>(), {
  src: '',
  size: 'md',
})

const SIZE_CLASS = {
  sm: 'h-avatar-sm w-avatar-sm text-caption',
  md: 'h-avatar-md w-avatar-md text-small',
  lg: 'h-avatar-lg w-avatar-lg text-h3',
} as const

const initial = computed(() => (props.name || '?').trim().slice(0, 1) || '?')
</script>

<template>
  <img
    v-if="src"
    :src="src"
    :alt="name"
    :class="['shrink-0 rounded-pill object-cover', SIZE_CLASS[size]]"
  >
  <span
    v-else
    :class="['inline-flex shrink-0 items-center justify-center rounded-pill bg-accent-soft font-semibold text-accent', SIZE_CLASS[size]]"
    aria-hidden="true"
  >{{ initial }}</span>
</template>
