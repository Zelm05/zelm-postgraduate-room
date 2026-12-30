<script setup lang="ts">
// 书本单页内容（v4 D-041）：日记页 / 作品页；只展示传入项，不取数，只用语义类名
// 作者操作按钮（编辑 / 切换公开 / 删除）轻量放在页顶，仅作者可见；点正文进入详情
import type { DiarySummary, WeatherOption, WorkItem } from '~/types/content'
import { diaryDetailPath, workDetailPath } from '~/constants/routes'
import { parseContentAttachments } from '~/utils/attachments'

const props = withDefaults(defineProps<{
  kind: 'diary' | 'work'
  item: DiarySummary | WorkItem
  weather?: WeatherOption[]
  owner?: boolean
  busy?: boolean
}>(), {
  weather: () => [],
  owner: false,
  busy: false,
})

const emit = defineEmits<{
  (e: 'edit', item: DiarySummary | WorkItem): void
  (e: 'toggle', item: DiarySummary | WorkItem): void
  (e: 'remove', item: DiarySummary | WorkItem): void
}>()

const diary = computed(() => (props.kind === 'diary' ? (props.item as DiarySummary) : null))
const work = computed(() => (props.kind === 'work' ? (props.item as WorkItem) : null))
const detailPath = computed(() => {
  if (diary.value) return diaryDetailPath(diary.value.slug)
  if (work.value) return workDetailPath(work.value.id)
  return ''
})
const isPublic = computed(() => (diary.value ?? work.value)?.is_public === 1)
const toggleText = computed(() => (isPublic.value ? '设为私有' : '公开'))
const parsedDiary = computed(() => (diary.value ? parseContentAttachments(diary.value.content) : { body: '', attachments: [] }))
const parsedWork = computed(() => (work.value ? parseContentAttachments(work.value.description || '') : { body: '', attachments: [] }))
const hasAttachments = computed(() => (diary.value ? parsedDiary.value.attachments.length : parsedWork.value.attachments.length) > 0)
</script>

<template>
  <article class="book-page flex h-full min-h-0 flex-col">
    <div v-if="owner" class="book-page-actions flex flex-wrap items-center gap-1">
      <button
        type="button"
        class="book-page-action"
        :disabled="busy"
        :aria-label="'编辑' + (diary ? '日记' : '项目作品')"
        @click.stop="emit('edit', item)"
      >
        <BaseIcon name="edit" size="sm" />
        编辑
      </button>
      <button
        type="button"
        class="book-page-action"
        :disabled="busy"
        :aria-label="toggleText + (diary ? '日记' : '项目作品')"
        @click.stop="emit('toggle', item)"
      >
        <BaseIcon :name="isPublic ? 'lock' : 'check'" size="sm" />
        {{ toggleText }}
      </button>
      <button
        type="button"
        class="book-page-action book-page-action--danger"
        :disabled="busy"
        :aria-label="'删除' + (diary ? '日记' : '项目作品')"
        @click.stop="emit('remove', item)"
      >
        <BaseIcon name="trash" size="sm" />
        删除
      </button>
    </div>

    <NuxtLink
      v-if="diary"
      :to="detailPath"
      class="book-page-body flex min-h-0 flex-1 flex-col gap-2 focus-visible:outline-none focus-visible:shadow-focus"
    >
      <header class="space-y-1">
        <BaseHeading :level="3" size="h3">{{ diary.title }}</BaseHeading>
        <DiaryMeta :date="diary.date" :weather="diary.weather" :options="weather" />
      </header>
      <div class="min-h-0 flex-1 overflow-y-auto">
        <BaseProse preserve-lines class="text-small">
          {{ parsedDiary.body }}
        </BaseProse>
      </div>
      <footer class="book-page-foot text-caption">
        阅读全文
        <BaseIcon name="arrow-right" size="sm" />
      </footer>
    </NuxtLink>

    <NuxtLink
      v-else-if="work"
      :to="detailPath"
      class="book-page-body flex min-h-0 flex-1 flex-col gap-2 focus-visible:outline-none focus-visible:shadow-focus"
    >
      <BaseHeading :level="3" size="h3">{{ work.title }}</BaseHeading>
      <div class="min-h-0 flex-1 overflow-y-auto">
        <p v-if="parsedWork.body" class="text-small text-ink-soft">{{ parsedWork.body }}</p>
      </div>
      <ul v-if="work.tags.length" class="flex flex-wrap gap-2">
        <li v-for="tag in work.tags" :key="tag">
          <BaseTag>{{ tag }}</BaseTag>
        </li>
      </ul>
      <footer class="book-page-foot text-caption">
        查看项目作品详情
        <BaseIcon name="arrow-right" size="sm" />
      </footer>
    </NuxtLink>
  </article>
</template>

<style scoped>
.book-page {
  position: relative;
  padding: var(--space-3) var(--space-4);
  gap: var(--space-2);
  color: var(--book-ink);
}

.book-page-actions {
  padding-bottom: var(--space-1);
  border-bottom: 1px dashed var(--book-page-border);
}

.book-page-action {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--size-touch);
  padding: 0 var(--space-2);
  border-radius: var(--radius-pill);
  font-size: var(--text-caption);
  color: var(--book-ink-soft);
  cursor: var(--cursor-leaf-hover);
}

.book-page-action:hover {
  color: var(--book-ink);
  background-color: var(--book-cover-bg);
}

.book-page-action--danger:hover {
  color: var(--book-ink);
}

.book-page-body {
  border-radius: var(--radius-md);
}

.book-page-foot {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--book-ink-soft);
}
</style>