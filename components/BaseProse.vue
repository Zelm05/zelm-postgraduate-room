<script setup lang="ts">
// 正文排版容器（DESIGN_SYSTEM §4.1）：68ch 行宽、左对齐；preserveLines 用于纯文本保留换行（日记全文）
withDefaults(defineProps<{
  preserveLines?: boolean
}>(), {
  preserveLines: false,
})
</script>

<template>
  <div
    class="max-w-prose text-body text-ink text-pretty"
    :class="preserveLines ? 'whitespace-pre-line' : 'space-y-4'"
  >
    <slot />
  </div>
</template>
