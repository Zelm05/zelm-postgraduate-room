<script setup lang="ts">
// 作品网格（DESIGN_SYSTEM §6.2 / §7.1）：移动 1 列 → md 2 列 → lg 3 列；无筛选
import type { WorkItem } from '~/types/content'

withDefaults(defineProps<{
  works: WorkItem[]
  headingLevel?: 2 | 3
  owner?: boolean
  busy?: boolean
}>(), {
  headingLevel: 3,
  owner: false,
  busy: false,
})

const emit = defineEmits<{
  (e: 'edit', work: WorkItem): void
  (e: 'toggle', work: WorkItem): void
  (e: 'remove', work: WorkItem): void
}>()
</script>

<template>
  <ul class="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
    <li v-for="work in works" :key="work.id">
      <WorkCard
        :work="work"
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
