<script setup lang="ts">
// 作品详情骨架：面包屑条 + 标题条 + 元信息条 + 封面矩形 + 正文行
</script>

<template>
  <div role="status" aria-busy="true" class="space-y-6">
    <span class="sr-only">加载中</span>
    <div class="space-y-4" aria-hidden="true">
      <SkeletonBlock class="h-4 w-20" />
      <SkeletonBlock class="h-8 w-2/3" />
      <SkeletonBlock class="h-4 w-16" />
    </div>
    <div class="overflow-hidden rounded-md border border-border bg-surface p-4 lg:p-6" aria-hidden="true">
      <SkeletonBlock class="aspect-video w-full" rounded="sm" />
    </div>
    <div class="max-w-prose space-y-3" aria-hidden="true">
      <SkeletonBlock v-for="n in 5" :key="n" class="h-4" :class="n === 5 ? 'w-1/2' : 'w-full'" />
    </div>
  </div>
</template>
