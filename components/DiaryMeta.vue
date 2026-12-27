<script setup lang="ts">
// 日记元信息（DESIGN_SYSTEM §7.1）：日期（等宽数字）+ 天气（emoji + 中文，取自 weather 选项，v10 D-048）
import type { WeatherCode, WeatherOption } from '~/types/content'

const props = withDefaults(defineProps<{
  date: string
  weather: WeatherCode
  options?: WeatherOption[]
}>(), {
  options: () => [],
})

const current = computed(() => props.options.find((m) => m.value === props.weather))
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 text-caption text-ink-soft">
    <time :datetime="date" class="tabular">
      <BaseIcon name="calendar" size="sm" />
      {{ date }}
    </time>
    <span v-if="current" class="inline-flex items-center gap-1">
      <span aria-hidden="true">{{ current.emoji }}</span>
      <span>{{ current.label }}</span>
    </span>
  </div>
</template>
