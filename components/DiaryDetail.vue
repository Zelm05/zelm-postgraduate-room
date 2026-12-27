<script setup lang="ts">
// 日记详情（DESIGN_SYSTEM §7.1 / IA.md §4.4）：面包屑 + 标题 + DiaryMeta + 全文（BaseProse）+ 返回链接
import type { DiaryDetail as DiaryDetailData, WeatherOption } from '~/types/content'
import { ROUTES } from '~/constants/routes'
import { parseContentAttachments } from '~/utils/attachments'

const props = withDefaults(defineProps<{
  diary: DiaryDetailData
  weather?: WeatherOption[]
}>(), {
  weather: () => [],
})
const parsed = computed(() => parseContentAttachments(props.diary.content))
</script>

<template>
  <article class="space-y-6">
    <nav aria-label="面包屑" class="text-small">
      <ol class="flex flex-wrap items-center gap-1 text-ink-soft">
        <li>
          <BaseLink :to="ROUTES.life" :underline="true" size="small">生活记录</BaseLink>
        </li>
        <li aria-hidden="true"><BaseIcon name="chevron-right" size="sm" /></li>
        <li aria-current="page" class="text-ink">{{ diary.title }}</li>
      </ol>
    </nav>
    <header class="space-y-3">
      <BaseHeading :level="1" size="h1">{{ diary.title }}</BaseHeading>
      <DiaryMeta :date="diary.date" :weather="diary.weather" :options="weather" />
    </header>
    <BaseProse preserve-lines>{{ parsed.body }}</BaseProse>
    <ContentAttachments :attachments="parsed.attachments" />
    <footer>
      <BaseLink :to="ROUTES.life" :underline="false">
        <BaseIcon name="arrow-left" size="sm" />
        返回生活记录列表
      </BaseLink>
    </footer>
  </article>
</template>