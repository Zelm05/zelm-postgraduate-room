<script setup lang="ts">
// 通用卡片骨架（列表/网格用）：媒体占位 + 标题条 + 元信息条 + 摘要行；rows 控制摘要行数
withDefaults(defineProps<{
  media?: boolean
  rows?: number
}>(), {
  media: true,
  rows: 2,
})
</script>

<template>
  <div class="rounded-md border border-border bg-surface p-4 lg:p-6" aria-hidden="true">
    <SkeletonBlock v-if="media" class="aspect-video w-full" rounded="sm" />
    <SkeletonBlock class="h-5 w-3/4" :class="media ? 'mt-4' : ''" />
    <div class="mt-3 flex gap-2">
      <SkeletonBlock class="h-3 w-20" />
      <SkeletonBlock class="h-3 w-12" />
    </div>
    <div class="mt-3 space-y-2">
      <SkeletonBlock v-for="n in rows" :key="n" class="h-3" :class="n === rows ? 'w-1/2' : 'w-full'" />
    </div>
  </div>
</template>
