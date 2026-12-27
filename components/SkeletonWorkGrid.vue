<script setup lang="ts">
// 作品网格骨架（IA.md §5.2）：6 张卡片占位（封面矩形 + 标题条 + 2 个标签胶囊），列数与网格一致
</script>

<template>
  <div role="status" aria-busy="true">
    <span class="sr-only">加载中</span>
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3" aria-hidden="true">
      <div v-for="n in 6" :key="n" class="rounded-md border border-border bg-surface p-4">
        <SkeletonBlock class="aspect-video w-full" rounded="sm" />
        <SkeletonBlock class="mt-4 h-5 w-3/4" />
        <div class="mt-3 flex gap-2">
          <SkeletonBlock class="h-5 w-12" />
          <SkeletonBlock class="h-5 w-12" />
        </div>
      </div>
    </div>
  </div>
</template>
