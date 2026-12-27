<script setup lang="ts">
// 资料列表（DESIGN_SYSTEM §7.1 / IA.md §4.5）：标题 + 标签 + 跳转链接；外链新窗口，站内静态文件拼 ASSET_BASE
// v3 V2（D-037）：owner=true 时显示可见性徽标与 编辑/切换公开/删除 操作（仅作者自己的内容）
import type { ResourceItem, SubjectOption } from '~/types/content'
import { resolveContentUrl } from '~/constants/routes'

const props = withDefaults(defineProps<{
  resources: ResourceItem[]
  subjects?: SubjectOption[]
  headingLevel?: 2 | 3
  owner?: boolean
  busy?: boolean
}>(), {
  subjects: () => [],
  headingLevel: 3,
  owner: false,
  busy: false,
})

const emit = defineEmits<{
  (e: 'edit', item: ResourceItem): void
  (e: 'toggle', item: ResourceItem): void
  (e: 'remove', item: ResourceItem): void
}>()

function subjectLabel(code: ResourceItem['subject']): string {
  return props.subjects.find((s) => s.value === code)?.label ?? ''
}

function isExternal(url: string): boolean {
  return /^https?:\/\//i.test(url)
}

function linkLabel(item: ResourceItem): string {
  return `查看资料：${item.title}${isExternal(item.url) ? '（外部链接，新窗口打开）' : ''}`
}
</script>

<template>
  <ul class="space-y-4">
    <li v-for="item in resources" :key="item.id">
      <BaseCard class="flex flex-col gap-4 p-4 lg:p-6">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="min-w-0 flex-1 space-y-2">
            <ContentStatusBadge v-if="owner" :published="item.published" :is-public="item.is_public" />
            <BaseHeading :level="headingLevel" size="h3">{{ item.title }}</BaseHeading>
            <div class="flex flex-wrap items-center gap-2">
              <BaseTag v-if="subjectLabel(item.subject)">{{ subjectLabel(item.subject) }}</BaseTag>
              <BaseTag v-for="tag in item.tags" :key="tag">{{ tag }}</BaseTag>
            </div>
          </div>
          <BaseLink
            v-if="item.url"
            :href="resolveContentUrl(item.url)"
            :aria-label="linkLabel(item)"
            :underline="false"
          >
            查看资料
            <BaseIcon :name="isExternal(item.url) ? 'external' : 'arrow-right'" size="sm" />
          </BaseLink>
        </div>
        <ContentOwnerActions
          v-if="owner"
          kind-label="资料"
          :published="item.published"
          :is-public="item.is_public"
          :busy="busy"
          @edit="emit('edit', item)"
          @toggle="emit('toggle', item)"
          @remove="emit('remove', item)"
        />
      </BaseCard>
    </li>
  </ul>
</template>
