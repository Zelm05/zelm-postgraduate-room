<script setup lang="ts">
// 空状态（IA.md §5.1 / DESIGN_SYSTEM §7.1）：CSS/SVG 线稿占位 + 标题 + 说明 + 可选链接；不显示重试按钮
// 文案可从 EMPTY_STATE_PRESETS 按编号（H-1 / L-1~L-6 / D-1）取，也可逐项传入
import { getCurrentInstance } from 'vue'
import { EMPTY_STATE_PRESETS, type EmptyPresetId, type EmptyStateCopy } from '~/constants/states'

const props = withDefaults(defineProps<{
  preset?: EmptyPresetId
  variant?: EmptyStateCopy['variant']
  title?: string
  description?: string
  actionLabel?: string
  actionTo?: string
  headingTag?: string
}>(), {
  title: '',
  description: '',
  actionLabel: '',
  actionTo: '',
  headingTag: 'h2',
})

// 父级监听 @action 时，操作以按钮派发（页面内状态切换用，如资料库「查看全部资料」重置筛选）；否则照旧渲染 BaseLink
const emit = defineEmits<{ (e: 'action'): void }>()
const instance = getCurrentInstance()
const hasActionListener = computed(() => !!instance?.vnode.props?.onAction)

const copy = computed(() => {
  const base = props.preset ? EMPTY_STATE_PRESETS[props.preset] : undefined
  return {
    variant: props.variant ?? base?.variant ?? 'sheet',
    title: props.title || base?.title || '',
    description: props.description || base?.description || '',
    actionLabel: props.actionLabel || base?.actionLabel || '',
    actionTo: props.actionTo || base?.actionTo || '',
  }
})
</script>

<template>
  <div class="flex flex-col items-center gap-4 py-10 text-center">
    <svg
      class="w-empty-art text-accent/50"
      viewBox="0 0 112 112"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <template v-if="copy.variant === 'sheet'">
        <rect x="26" y="18" width="60" height="76" rx="3" />
        <path d="M38 38h36M38 50h36M38 62h24" />
      </template>
      <template v-else-if="copy.variant === 'checklist'">
        <rect x="26" y="18" width="60" height="76" rx="3" />
        <path d="M36 36l4 4 7-8M52 36h20M36 54l4 4 7-8M52 54h20M36 72l4 4 7-8M52 72h20" />
      </template>
      <template v-else-if="copy.variant === 'calendar'">
        <rect x="20" y="26" width="72" height="66" rx="3" />
        <path d="M20 44h72M36 18v14M76 18v14" />
        <path d="M36 58h6M53 58h6M70 58h6M36 74h6M53 74h6" />
      </template>
      <template v-else-if="copy.variant === 'missing'">
        <path d="M26 18h44l16 16v60H26z" />
        <path d="M70 18v16h16" />
        <path d="M46 48a10 10 0 1 1 14 9c-2 2-4 3-4 7" />
        <path d="M56 74v1.5" />
      </template>
      <template v-else>
        <rect x="18" y="26" width="76" height="62" rx="3" />
        <path d="M18 68l20-18 16 14 12-10 28 20" />
        <circle cx="40" cy="44" r="5" />
      </template>
    </svg>
    <div class="space-y-2">
      <component :is="headingTag" class="font-serif-latin text-h3 tracking-[-0.02em] text-ink">{{ copy.title }}</component>
      <p v-if="copy.description" class="text-small text-ink-soft">{{ copy.description }}</p>
    </div>
    <button
      v-if="copy.actionLabel && hasActionListener"
      type="button"
      class="inline-flex min-h-touch items-center gap-1 rounded-sm text-small text-accent hover:text-accent-hover focus-visible:outline-none focus-visible:shadow-focus"
      @click="emit('action')"
    >
      {{ copy.actionLabel }}
      <BaseIcon name="arrow-right" size="sm" />
    </button>
    <BaseLink v-else-if="copy.actionLabel && copy.actionTo" :to="copy.actionTo" :underline="false">
      {{ copy.actionLabel }}
      <BaseIcon name="arrow-right" size="sm" />
    </BaseLink>
  </div>
</template>
