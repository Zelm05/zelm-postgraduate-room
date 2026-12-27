<script setup lang="ts">
// 错误状态（IA.md §5.3 / DESIGN_SYSTEM §7.1）：danger 线稿 + 标题 + 说明 + 重新加载；不展示技术错误信息
// 文案可从 ERROR_STATE_PRESETS 按编号（E-1 / E-2）取；监听 @retry 可改为重新请求本区块，否则刷新页面
// 阶段 14：详情页 E-1 态传 heading，补一个 sr-only h1（与 D-1/D-2 的 sr-only h1 对齐，页面有且仅有一个 h1）
import { getCurrentInstance } from 'vue'
import { ERROR_STATE_PRESETS, type ErrorPresetId, type ErrorStateCopy } from '~/constants/states'

const props = withDefaults(defineProps<{
  preset?: ErrorPresetId
  variant?: ErrorStateCopy['variant']
  title?: string
  description?: string
  actionLabel?: string
  heading?: string
}>(), {
  title: '',
  description: '',
  actionLabel: '重新加载',
  heading: '',
})

const emit = defineEmits<{ (e: 'retry'): void }>()
// retry 已由 defineEmits 声明，监听器不会落在 $attrs 里；改从 vnode.props 判断父级是否接了 @retry
const instance = getCurrentInstance()

const copy = computed(() => {
  const base = props.preset ? ERROR_STATE_PRESETS[props.preset] : undefined
  return {
    variant: props.variant ?? base?.variant ?? 'block',
    title: props.title || base?.title || ERROR_STATE_PRESETS['E-1'].title,
    description: props.description || base?.description || ERROR_STATE_PRESETS['E-1'].description,
  }
})

function onAction() {
  const props = instance?.vnode.props ?? {}
  if (props.onRetry || props['onRetryOnce']) {
    emit('retry')
  } else if (typeof window !== 'undefined') {
    window.location.reload()
  }
}
</script>

<template>
  <div
    role="alert"
    class="flex flex-col items-center gap-4 py-10 text-center"
    :class="copy.variant === 'page' ? 'py-16' : ''"
  >
    <h1 v-if="heading" class="sr-only">{{ heading }}</h1>
    <svg
      class="w-empty-art text-danger"
      viewBox="0 0 112 112"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="56" cy="56" r="34" />
      <path d="M56 38v22M56 72v1.5" />
    </svg>
    <div class="space-y-2">
      <p class="font-serif text-h3 text-ink">{{ copy.title }}</p>
      <p class="text-small text-ink-soft">{{ copy.description }}</p>
    </div>
    <BaseButton variant="primary" size="md" @click="onAction">
      {{ actionLabel }}
    </BaseButton>
  </div>
</template>
