<script setup lang="ts">
// 科目筛选条（DESIGN_SYSTEM §7.1 / IA.md §4.5 / D-018）：按钮组，客户端可见状态切换
// 只负责渲染与派发 select，不读 URL、不取数；选中态用 current + aria-current
import type { SubjectCode, SubjectOption } from '~/types/content'

const props = withDefaults(defineProps<{
  subjects?: SubjectOption[]
  current?: SubjectCode | null
}>(), {
  subjects: () => [],
  current: null,
})

const emit = defineEmits<{ (e: 'select', value: SubjectCode | null): void }>()

const options = computed(() => {
  const sorted = [...props.subjects].sort((a, b) => a.order - b.order)
  return [{ value: null as SubjectCode | null, label: '全部' }, ...sorted.map((s) => ({ value: s.value as SubjectCode | null, label: s.label }))]
})
</script>

<template>
  <div role="group" aria-label="科目筛选">
    <ul class="flex flex-wrap gap-2">
      <li v-for="opt in options" :key="opt.value ?? 'all'">
        <button
          type="button"
          :aria-current="current === opt.value ? 'true' : undefined"
          class="inline-flex min-h-touch items-center rounded-pill border px-3 text-small transition-colors focus-visible:outline-none focus-visible:shadow-focus"
          :class="current === opt.value
            ? 'border-accent bg-accent-soft text-accent font-medium'
            : 'border-border bg-surface text-ink-soft hover:border-border-strong hover:text-ink'"
          @click="emit('select', opt.value)"
        >
          {{ opt.label }}
        </button>
      </li>
    </ul>
  </div>
</template>
