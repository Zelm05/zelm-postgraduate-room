<script setup lang="ts">
// 作品详情（DESIGN_SYSTEM §7.1 / IA.md §4.6 / D-019）：面包屑 + 标题（h1）+ 元信息 + 封面/占位 + 正文（BaseProse）+ tags + 返回
import type { WorkItem } from '~/types/content'
import { ROUTES, resolveAssetPath } from '~/constants/routes'
import { parseContentAttachments } from '~/utils/attachments'

const props = withDefaults(defineProps<{
  work: WorkItem
  headingLevel?: 1 | 2 | 3
}>(), {
  headingLevel: 1,
})

const coverSrc = computed(() => resolveAssetPath(props.work.cover))
const failed = ref(false)
const imgEl = ref<HTMLImageElement | null>(null)
watch(coverSrc, () => { failed.value = false })

// SSR 输出的 <img> 可能在 hydration 前就已加载失败，error 事件监听不上；挂载后补检一次
onMounted(() => {
  const img = imgEl.value
  if (img && img.complete && img.naturalWidth === 0) failed.value = true
})
const createdAt = computed(() => props.work.created_at.slice(0, 10))
const headingSize = computed(() => (props.headingLevel === 1 ? 'h1' : props.headingLevel === 2 ? 'h2' : 'h3'))
const parsed = computed(() => parseContentAttachments(props.work.description || ''))
</script>

<template>
  <article class="space-y-6">
    <nav aria-label="面包屑" class="text-small">
      <ol class="flex flex-wrap items-center gap-1 text-ink-soft">
        <li>
          <BaseLink :to="ROUTES.works" :underline="true" size="small">项目作品</BaseLink>
        </li>
        <li aria-hidden="true"><BaseIcon name="chevron-right" size="sm" /></li>
        <li aria-current="page" class="text-ink">{{ work.title }}</li>
      </ol>
    </nav>
    <header class="space-y-2">
      <BaseHeading :level="headingLevel" :size="headingSize">{{ work.title }}</BaseHeading>
      <p v-if="createdAt" class="tabular text-caption text-ink-soft">
        <time :datetime="createdAt">{{ createdAt }}</time>
      </p>
    </header>
    <div class="overflow-hidden rounded-md border border-border bg-surface-muted">
      <img
        v-if="coverSrc && !failed"
        ref="imgEl"
        :src="coverSrc"
        :alt="work.title"
        loading="lazy"
        decoding="async"
        class="aspect-video w-full object-cover"
        @error="failed = true"
      >
      <div
        v-else
        class="flex aspect-video w-full items-center justify-center text-ink-faint"
      >
        <BaseIcon name="image" size="lg" />
      </div>
    </div>
    <BaseProse preserve-lines>
      <p v-if="parsed.body">{{ parsed.body }}</p>
    </BaseProse>
    <ContentAttachments :attachments="parsed.attachments" />
    <ul v-if="work.tags.length" class="flex flex-wrap gap-2">
      <li v-for="tag in work.tags" :key="tag">
        <BaseTag>{{ tag }}</BaseTag>
      </li>
    </ul>
    <footer>
      <BaseLink :to="ROUTES.works" :underline="false">
        <BaseIcon name="arrow-left" size="sm" />
        返回项目作品列表
      </BaseLink>
    </footer>
  </article>
</template>