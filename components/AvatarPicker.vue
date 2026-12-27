<script setup lang="ts">
// 八选预设头像（v9 D-047）：八宫格单选，radiogroup + aria-checked；v-model 为选中的头像路径
import { AVATAR_PRESETS, DEFAULT_AVATAR } from '~/constants/profile'

const model = defineModel<string>({ default: DEFAULT_AVATAR })
const props = defineProps<{ label?: string; disabled?: boolean }>()

const selected = computed(() => (AVATAR_PRESETS as readonly string[]).includes(model.value) ? model.value : DEFAULT_AVATAR)
const groupLabel = computed(() => props.label || '选择预设头像')

function pick(src: string) {
  if (props.disabled) return
  model.value = src
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <span class="text-small font-medium text-ink">{{ groupLabel }}</span>
    <div role="radiogroup" :aria-label="groupLabel" class="grid grid-cols-4 gap-3 sm:grid-cols-8">
      <button
        v-for="(src, index) in AVATAR_PRESETS"
        :key="src"
        type="button"
        role="radio"
        :aria-checked="selected === src ? 'true' : 'false'"
        :aria-label="'预设头像 ' + (index + 1)"
        :disabled="disabled"
        class="inline-flex min-h-touch items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:shadow-focus disabled:cursor-not-allowed disabled:opacity-60"
        :class="selected === src ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface' : 'hover:bg-accent-soft'"
        @click="pick(src)"
      >
        <img :src="src" alt="" class="h-10 w-10 rounded-full" draggable="false">
      </button>
    </div>
  </div>
</template>
