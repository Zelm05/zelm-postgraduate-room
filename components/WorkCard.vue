<script setup lang="ts">
// 作品卡片（DESIGN_SYSTEM §7.1 / IA.md §4.6）：封面/占位 + 标题（链到详情）+ 描述 + tags；cover 空串或加载失败走占位样式
// v3 V2（D-037）：owner=true 时显示可见性徽标与 编辑/切换公开/删除 操作（仅作者自己的内容）
import type { WorkItem } from '~/types/content'
import { resolveAssetPath, workDetailPath } from '~/constants/routes'

const props = withDefaults(defineProps<{
  work: WorkItem
  headingLevel?: 2 | 3
  owner?: boolean
  busy?: boolean
}>(), {
  headingLevel: 3,
  owner: false,
  busy: false,
})

const emit = defineEmits<{
  (e: 'edit', work: WorkItem): void
  (e: 'toggle', work: WorkItem): void
  (e: 'remove', work: WorkItem): void
}>()

const coverSrc = computed(() => resolveAssetPath(props.work.cover))
const detailHref = computed(() => workDetailPath(props.work.id))
const failed = ref(false)
const imgEl = ref<HTMLImageElement | null>(null)

watch(coverSrc, () => { failed.value = false })

// SSR 输出的 <img> 可能在 hydration 前就已加载失败，error 事件监听不上；挂载后补检一次
onMounted(() => {
  const img = imgEl.value
  if (img && img.complete && img.naturalWidth === 0) failed.value = true
})
</script>

<template>
  <BaseCard as="article" class="flex h-full flex-col overflow-hidden">
    <div class="aspect-video w-full overflow-hidden border-b border-border bg-surface-muted">
      <img
        v-if="coverSrc && !failed"
        ref="imgEl"
        :src="coverSrc"
        :alt="work.title"
        loading="lazy"
        decoding="async"
        class="h-full w-full object-cover"
        @error="failed = true"
      >
      <div v-else class="flex h-full w-full items-center justify-center text-ink-faint">
        <BaseIcon name="image" size="lg" />
      </div>
    </div>
    <div class="flex flex-1 flex-col gap-2 p-4 lg:p-6">
      <ContentStatusBadge v-if="owner" :published="work.published" :is-public="work.is_public" />
      <BaseHeading :level="headingLevel" size="h3">
        <NuxtLink
          :to="detailHref"
          class="rounded-sm focus-visible:outline-none focus-visible:shadow-focus hover:text-accent"
        >
          {{ work.title }}
        </NuxtLink>
      </BaseHeading>
      <p v-if="work.description" class="text-small text-ink-soft">{{ work.description }}</p>
      <ul v-if="work.tags.length" class="mt-auto flex flex-wrap gap-2 pt-2">
        <li v-for="tag in work.tags" :key="tag">
          <BaseTag>{{ tag }}</BaseTag>
        </li>
      </ul>
      <div class="pt-1">
        <BaseLink :to="detailHref" :underline="false">
          查看详情
          <BaseIcon name="arrow-right" size="sm" />
        </BaseLink>
      </div>
      <ContentOwnerActions
        v-if="owner"
        class="pt-2"
        kind-label="项目作品"
        :published="work.published"
        :is-public="work.is_public"
        :busy="busy"
        @edit="emit('edit', work)"
        @toggle="emit('toggle', work)"
        @remove="emit('remove', work)"
      />
    </div>
  </BaseCard>
</template>
