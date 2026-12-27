<script setup lang="ts">
// 帖子详情骨架（DESIGN_SYSTEM §7.2）：正文卡 + 评论占位
</script>

<template>
  <div role="status" aria-busy="true">
    <span class="sr-only">加载中</span>
    <div class="mt-2 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]" aria-hidden="true">
      <div class="min-w-0">
        <div class="rounded-xl border border-border bg-surface p-4 shadow-sm md:p-6">
          <SkeletonBlock class="h-8 w-3/4" />
          <div class="mt-4 flex items-center gap-3">
            <SkeletonBlock class="h-avatar-md w-avatar-md" rounded="pill" />
            <div class="space-y-2">
              <SkeletonBlock class="h-4 w-24" />
              <SkeletonBlock class="h-3 w-32" />
            </div>
          </div>
          <SkeletonBlock class="mt-6 h-4 w-full" />
          <SkeletonBlock class="mt-2 h-4 w-full" />
          <SkeletonBlock class="mt-2 h-4 w-2/3" />
          <div class="mt-6 flex gap-3 border-t border-border pt-4">
            <SkeletonBlock class="h-9 w-24" rounded="pill" />
            <SkeletonBlock class="h-9 w-24" rounded="pill" />
          </div>
        </div>
        <div class="mt-8">
          <SkeletonBlock class="h-6 w-32" />
          <SkeletonBlock class="mt-4 h-4 w-full" />
          <SkeletonBlock class="mt-2 h-4 w-1/2" />
        </div>
      </div>
      <div class="hidden lg:block">
        <div class="rounded-xl border border-border bg-surface p-4 shadow-sm">
          <SkeletonBlock class="h-avatar-lg w-avatar-lg" rounded="pill" />
          <SkeletonBlock class="mt-3 h-5 w-24" />
          <SkeletonBlock class="mt-2 h-3 w-32" />
        </div>
      </div>
    </div>
  </div>
</template>
