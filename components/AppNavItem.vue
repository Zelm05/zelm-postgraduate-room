<script setup lang="ts">
import type { NavItem } from '~/constants/nav'

const props = defineProps<{
  item: NavItem
  active: boolean
}>()

const linkClass = computed(() => [
  'inline-flex min-h-touch items-center rounded-pill px-3 text-small font-medium transition-colors focus-visible:outline-none focus-visible:shadow-focus',
  props.active ? 'bg-accent text-on-accent' : 'text-ink-soft hover:bg-accent-soft hover:text-ink',
])
</script>

<template>
  <AppSmartLink :to="item.path" :class="linkClass" :aria-current="active ? 'page' : undefined">
    {{ item.label }}
  </AppSmartLink>
</template>
