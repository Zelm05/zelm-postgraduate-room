<script setup lang="ts">
// 帖子流骨架（DESIGN_SYSTEM §7.2）：3 条卡片占位
withDefaults(defineProps<{
  count?: number
}>(), {
  count: 3,
})
</script>

<template>
  <div role="status" aria-busy="true">
    <span class="sr-only">加载中</span>
    <div class="space-y-4" aria-hidden="true">
      <div v-for="n in count" :key="n" class="rounded-lg border border-border bg-surface p-4 md:p-6">
        <div class="flex items-center gap-3">
          <SkeletonBlock class="h-avatar-md w-avatar-md" rounded="pill" />
          <div class="flex-1 space-y-2">
            <SkeletonBlock class="h-4 w-24" />
            <SkeletonBlock class="h-3 w-32" />
          </div>
        </div>
        <SkeletonBlock class="mt-4 h-5 w-3/4" />
        <SkeletonBlock class="mt-3 h-3 w-full" />
        <SkeletonBlock class="mt-2 h-3 w-1/2" />
        <div class="mt-4 flex gap-3">
          <SkeletonBlock class="h-5 w-16" />
          <SkeletonBlock class="h-5 w-16" />
        </div>
      </div>
    </div>
  </div>
</template>
