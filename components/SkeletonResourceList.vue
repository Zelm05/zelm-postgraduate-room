<script setup lang="ts">
// 资料库骨架（IA.md §5.2）：筛选条 5 个胶囊 + 4 行（标题条 + 2 个标签胶囊 + 右侧链接短条）
</script>

<template>
  <div role="status" aria-busy="true" class="space-y-6">
    <span class="sr-only">加载中</span>
    <div class="flex flex-wrap gap-2" aria-hidden="true">
      <SkeletonBlock v-for="n in 5" :key="n" class="h-8 w-16" rounded="pill" />
    </div>
    <div class="space-y-4" aria-hidden="true">
      <div
        v-for="n in 4"
        :key="n"
        class="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-surface p-4 lg:p-6"
      >
        <div class="flex-1 space-y-3">
          <SkeletonBlock class="h-5 w-2/3" />
          <div class="flex gap-2">
            <SkeletonBlock class="h-5 w-12" />
            <SkeletonBlock class="h-5 w-12" />
          </div>
        </div>
        <SkeletonBlock class="h-4 w-16" />
      </div>
    </div>
  </div>
</template>
