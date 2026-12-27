<script setup lang="ts">
// 文本链接（DESIGN_SYSTEM §7.1）：外链自动 target="_blank" rel="noopener"；站内用 NuxtLink
const props = withDefaults(defineProps<{
  to?: string
  href?: string
  underline?: boolean
  size?: 'small' | 'body' | 'caption'
}>(), {
  underline: true,
  size: 'small',
})

const isExternal = computed(() => !!props.href && /^https?:\/\//i.test(props.href))

const classes = computed(() => [
  'inline-flex min-h-touch items-center gap-1 rounded-sm text-accent hover:text-accent-hover focus-visible:outline-none focus-visible:shadow-focus',
  props.underline ? 'underline underline-offset-2' : '',
  props.size === 'body' ? 'text-body' : props.size === 'caption' ? 'text-caption' : 'text-small',
])
</script>

<template>
  <NuxtLink v-if="to && !isExternal" :to="to" :class="classes">
    <slot />
  </NuxtLink>
  <a
    v-else
    :href="href ?? to"
    :class="classes"
    :target="isExternal ? '_blank' : undefined"
    :rel="isExternal ? 'noopener noreferrer' : undefined"
  >
    <slot />
  </a>
</template>
