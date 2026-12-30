<script setup lang="ts">
// 勋章卡片（IA v2 §4.12 / D-032）：已获得高亮 + 获得时间；未获得灰色锁定 + 获得条件
import type { BadgeItem } from '~/types/content'
import { formatDateTime } from '~/utils/format'

const props = defineProps<{
  badge: BadgeItem
}>()

const conditionText = computed(() => {
  const b = props.badge
  if (b.condition_type === 'post_count') return '发布 ' + b.condition_value + ' 条帖子'
  if (b.condition_type === 'like_received') return '帖子累计获得 ' + b.condition_value + ' 个赞'
  return b.description
})
</script>

<template>
  <BaseCard
    as="li"
    class="flex h-full flex-col gap-3 p-4 md:p-5"
    :class="badge.earned ? 'border-accent bg-accent-soft' : 'bg-surface-muted'"
  >
    <div class="flex items-start gap-3">
      <span
        class="flex h-icon-tile w-icon-tile shrink-0 items-center justify-center rounded-pill text-h2"
        :class="badge.earned ? 'bg-surface' : 'bg-surface-muted grayscale'"
        aria-hidden="true"
      >{{ badge.icon || '🏅' }}</span>
      <div class="min-w-0 flex-1">
        <h3 class="break-words font-serif text-h3" :class="badge.earned ? 'text-ink' : 'text-ink-soft'">{{ badge.name }}</h3>
        <p class="mt-1 break-words text-small" :class="badge.earned ? 'text-ink-soft' : 'text-ink-faint'">{{ badge.description }}</p>
      </div>
    </div>

    <div class="mt-auto flex flex-wrap items-center gap-2 border-t pt-3" :class="badge.earned ? 'border-accent' : 'border-border'">
      <template v-if="badge.earned">
        <span class="inline-flex items-center gap-1 rounded-pill bg-accent px-2 py-1 text-caption font-medium text-on-accent">
          <BaseIcon name="award" size="sm" />
          已获得
        </span>
        <span v-if="badge.awarded_at" class="text-caption text-ink-soft">获得于 {{ formatDateTime(badge.awarded_at) }}</span>
      </template>
      <template v-else>
        <span class="inline-flex items-center gap-1 rounded-pill border border-border-strong bg-surface px-2 py-1 text-caption font-medium text-ink-soft">
          <BaseIcon name="lock" size="sm" />
          未获得
        </span>
        <span class="text-caption text-ink-faint">获得条件：{{ conditionText }}</span>
      </template>
    </div>
  </BaseCard>
</template>
