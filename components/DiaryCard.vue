<script setup lang="ts">
// 日记列表卡（DESIGN_SYSTEM §7.1）：标题 + DiaryMeta + 纯文本摘要（列表 80 字 / 首页 60 字，由查询层截断）+ 链接
// v3 V2（D-037）：owner=true 时显示可见性徽标与 编辑/切换公开/删除 操作（仅作者自己的内容）
import type { DiarySummary, WeatherOption } from '~/types/content'
import { diaryDetailPath } from '~/constants/routes'

const props = withDefaults(defineProps<{
  diary: DiarySummary
  weather?: WeatherOption[]
  headingLevel?: 2 | 3
  owner?: boolean
  busy?: boolean
}>(), {
  weather: () => [],
  headingLevel: 3,
  owner: false,
  busy: false,
})

const emit = defineEmits<{
  (e: 'edit', diary: DiarySummary): void
  (e: 'toggle', diary: DiarySummary): void
  (e: 'remove', diary: DiarySummary): void
}>()

const href = computed(() => diaryDetailPath(props.diary.slug))
</script>

<template>
  <BaseCard as="article" interactive class="h-full p-4 lg:p-6">
    <div v-if="owner" class="mb-2">
      <ContentStatusBadge :published="diary.published" :is-public="diary.is_public" />
    </div>
    <BaseHeading :level="headingLevel" size="h3">
      <NuxtLink
        :to="href"
        class="rounded-sm focus-visible:outline-none focus-visible:shadow-focus hover:text-accent"
      >
        {{ diary.title }}
      </NuxtLink>
    </BaseHeading>
    <DiaryMeta class="mt-2" :date="diary.date" :weather="diary.weather" :options="weather" />
    <p v-if="diary.content" class="mt-3 text-small text-ink-soft">
      {{ diary.content }}
    </p>
    <div class="mt-3">
      <BaseLink :to="href" :underline="false">
        阅读全文
        <BaseIcon name="arrow-right" size="sm" />
      </BaseLink>
    </div>
    <ContentOwnerActions
      v-if="owner"
      class="mt-3"
      kind-label="日记"
      :published="diary.published"
      :is-public="diary.is_public"
      :busy="busy"
      @edit="emit('edit', diary)"
      @toggle="emit('toggle', diary)"
      @remove="emit('remove', diary)"
    />
  </BaseCard>
</template>
