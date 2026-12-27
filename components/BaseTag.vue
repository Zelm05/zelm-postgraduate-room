<script setup lang="ts">
// 标签胶囊（DESIGN_SYSTEM §7.1）：surface-muted 底 + caption 字；内容由插槽传入
</script>

<template>
  <span class="inline-flex items-center rounded-sm bg-surface-muted px-2 py-1 text-caption text-ink-soft">
    <slot />
  </span>
</template>
