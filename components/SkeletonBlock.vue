<script setup lang="ts">
// 单个骨架块（DESIGN_SYSTEM §7.1）：bg-skeleton + 脉动；纯装饰 aria-hidden
withDefaults(defineProps<{
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'pill'
}>(), {
  rounded: 'sm',
})

const ROUNDED_CLASS = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  pill: 'rounded-pill',
} as const
</script>

<template>
  <div
    class="animate-pulse bg-skeleton motion-reduce:animate-none"
    :class="ROUNDED_CLASS[rounded]"
    aria-hidden="true"
  />
</template>
