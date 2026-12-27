<script setup lang="ts">
// 日记普通列表视图（默认降级版，不依赖 3D token；DESIGN_SYSTEM §7.1）
import type { DiarySummary, WeatherOption } from '~/types/content'

withDefaults(defineProps<{
  diaries: DiarySummary[]
  weather?: WeatherOption[]
  headingLevel?: 2 | 3
  owner?: boolean
  busy?: boolean
}>(), {
  weather: () => [],
  headingLevel: 3,
  owner: false,
  busy: false,
})

const emit = defineEmits<{
  (e: 'edit', diary: DiarySummary): void
  (e: 'toggle', diary: DiarySummary): void
  (e: 'remove', diary: DiarySummary): void
}>()
</script>

<template>
  <ul class="space-y-4 lg:space-y-6">
    <li v-for="diary in diaries" :key="diary.id">
      <DiaryCard
        :diary="diary"
        :weather="weather"
        :heading-level="headingLevel"
        :owner="owner"
        :busy="busy"
        @edit="emit('edit', $event)"
        @toggle="emit('toggle', $event)"
        @remove="emit('remove', $event)"
      />
    </li>
  </ul>
</template>
