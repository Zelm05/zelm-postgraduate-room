<script setup lang="ts">
// 日记区骨架（IA.md §5.2）：书本位 1 个矩形 + 下方列表视图 3 行（标题条 + 日期短条）
</script>

<template>
  <div role="status" aria-busy="true" class="space-y-6">
    <span class="sr-only">加载中</span>
    <SkeletonBlock class="aspect-video w-full" rounded="lg" />
    <div class="space-y-4" aria-hidden="true">
      <div v-for="n in 3" :key="n" class="rounded-md border border-border bg-surface p-4 lg:p-6">
        <SkeletonBlock class="h-5 w-3/4" />
        <div class="mt-3 flex gap-2">
          <SkeletonBlock class="h-3 w-20" />
          <SkeletonBlock class="h-3 w-12" />
        </div>
      </div>
    </div>
  </div>
</template>
