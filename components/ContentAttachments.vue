<script setup lang="ts">
// v6 D-044 正文附件展示：图片缩略图（点击打开原图），其他格式给下载链接。
import type { ContentAttachment } from '~/utils/attachments'

defineProps<{
  attachments: ContentAttachment[]
}>()
</script>

<template>
  <div v-if="attachments.length" class="mt-4 flex flex-col gap-3" role="group" aria-label="附件">
    <template v-for="(item, index) in attachments" :key="item.url + '-' + index">
      <a
        v-if="item.image"
        :href="item.url"
        target="_blank"
        rel="noopener noreferrer"
        class="block w-fit max-w-full overflow-hidden rounded-lg border border-border bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
      >
        <img :src="item.url" :alt="item.name" loading="lazy" class="max-h-64 max-w-full object-contain">
        <span class="block truncate px-3 py-1 text-caption text-ink-faint">{{ item.name }}</span>
      </a>
      <a
        v-else
        :href="item.url"
        target="_blank"
        rel="noopener noreferrer"
        download
        class="flex w-fit max-w-full items-center gap-2 rounded-md border border-border-strong bg-surface px-3 py-2 text-small text-ink hover:bg-accent-soft focus-visible:outline-none focus-visible:shadow-focus"
      >
        <BaseIcon name="file-text" size="sm" />
        <span class="truncate">{{ item.name }}</span>
        <span class="flex-none text-caption text-ink-faint">下载</span>
      </a>
    </template>
  </div>
</template>
