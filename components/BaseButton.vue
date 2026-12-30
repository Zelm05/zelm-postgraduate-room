<script setup lang="ts">
// 统一按钮（DESIGN_SYSTEM v2 §2.9 / §7.1）：主 / 次 / 幽灵 / 危险，胶囊圆角，focus token，最小触摸 44px
const props = withDefaults(defineProps<{
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'cta'
  size?: 'sm' | 'md'
  to?: string
  href?: string
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  block?: boolean
}>(), {
  variant: 'primary',
  size: 'md',
  type: 'button',
  disabled: false,
  block: false,
})

const VARIANT_CLASS = {
  primary: 'bg-accent text-on-accent hover:bg-accent-hover',
  secondary: 'border border-border-strong bg-surface text-ink hover:bg-surface-muted',
  ghost: 'text-accent hover:bg-accent-soft hover:text-accent-hover',
  danger: 'bg-danger text-on-accent hover:bg-danger/90',
  cta: 'bg-cta text-on-cta hover:shadow-glow',
} as const

const SIZE_CLASS = {
  sm: 'px-3 py-1 text-caption',
  md: 'px-4 py-2 text-small',
} as const

const isExternal = computed(() => !!props.href && /^https?:\/\//i.test(props.href))

const classes = computed(() => [
  'inline-flex min-h-touch min-w-touch items-center justify-center gap-2 rounded-pill font-medium transition-colors focus-visible:outline-none focus-visible:shadow-focus',
  VARIANT_CLASS[props.variant],
  SIZE_CLASS[props.size],
  props.block ? 'w-full' : '',
  props.disabled ? 'cursor-not-allowed opacity-60' : '',
])
</script>

<template>
  <NuxtLink v-if="to && !disabled" :to="to" :class="classes">
    <slot />
  </NuxtLink>
  <a
    v-else-if="href && !disabled"
    :href="href"
    :class="classes"
    :target="isExternal ? '_blank' : undefined"
    :rel="isExternal ? 'noopener noreferrer' : undefined"
  >
    <slot />
  </a>
  <button v-else :type="type" :disabled="disabled" :class="classes">
    <slot />
  </button>
</template>
