<script setup lang="ts">
// 区块：标题（h2）+ 内容槽 + 可选操作槽；section 用 aria-labelledby 关联标题
withDefaults(defineProps<{
  title: string
  headingId?: string
  level?: 2 | 3
}>(), {
  level: 2,
})
</script>

<template>
  <section class="space-y-4" :aria-labelledby="headingId">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <BaseHeading :id="headingId" :level="level" :size="level === 2 ? 'h2' : 'h3'">
        {{ title }}
      </BaseHeading>
      <slot name="actions" />
    </div>
    <slot />
  </section>
</template>
