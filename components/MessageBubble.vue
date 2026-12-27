<script setup lang="ts">
// 消息气泡（IA v2 §4.6 / DESIGN_SYSTEM v2）：自己右对齐 accent-soft，对方左对齐 surface + 边框；系统消息居中
import type { MessageItem } from '~/types/content'
import { formatDateTime, toDateTimeAttr } from '~/utils/format'

defineProps<{
  message: MessageItem
  peerName?: string
}>()
</script>

<template>
  <li v-if="message.type === 'system'" class="flex justify-center">
    <p class="max-w-prose rounded-pill bg-surface-muted px-3 py-1 text-center text-caption text-ink-soft">{{ message.body }}</p>
  </li>
  <li v-else class="flex" :class="message.is_mine ? 'justify-end' : 'justify-start'">
    <div class="flex max-w-md flex-col gap-1" :class="message.is_mine ? 'items-end' : 'items-start'">
      <p
        class="whitespace-pre-line break-words rounded-lg px-3 py-2 text-small text-ink"
        :class="message.is_mine ? 'bg-accent-soft' : 'border border-border bg-surface'"
      >{{ message.body }}</p>
      <div class="flex items-center gap-2">
        <span class="sr-only">{{ message.is_mine ? '我' : (peerName || '对方') }}</span>
        <time class="tabular text-caption text-ink-faint" :datetime="toDateTimeAttr(message.created_at)">{{ formatDateTime(message.created_at) }}</time>
        <span v-if="message.is_mine" class="text-caption text-ink-faint">{{ message.read_at ? '已读' : '未读' }}</span>
      </div>
    </div>
  </li>
</template>
