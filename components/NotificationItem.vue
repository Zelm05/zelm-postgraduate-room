<script setup lang="ts">
// 通知条目（IA v2 §4.7 / D-031）：类型图标 + 标题/内容 + 时间 + 未读点；未读可标记已读
import type { NotificationItem as Notification, NotificationType } from '~/types/content'
import { formatDateTime, toDateTimeAttr } from '~/utils/format'

const props = defineProps<{
  notification: Notification
  updating?: boolean
}>()

const emit = defineEmits<{
  (e: 'read', notificationId: number): void
  (e: 'open', notification: Notification): void
}>()

const ICON_BY_TYPE: Record<NotificationType, 'user-plus' | 'check' | 'comment' | 'heart' | 'bookmark' | 'bell' | 'shield'> = {
  friend_request: 'user-plus',
  friend_accepted: 'check',
  comment: 'comment',
  like: 'heart',
  favorite: 'bookmark',
  system: 'bell',
  admin: 'shield',
}

const TYPE_LABEL: Record<NotificationType, string> = {
  friend_request: '好友申请',
  friend_accepted: '好友通过',
  comment: '回复',
  like: '点赞',
  favorite: '收藏',
  system: '系统',
  admin: '管理员',
}

const iconName = computed(() => ICON_BY_TYPE[props.notification.type] || 'bell')
const typeLabel = computed(() => TYPE_LABEL[props.notification.type] || '通知')
const actorName = computed(() => props.notification.actor?.nickname || '')
</script>

<template>
  <BaseCard
    as="li"
    class="flex flex-col gap-3 p-4 md:p-5"
    :class="notification.is_read ? '' : 'border-accent bg-accent-soft/40'"
  >
    <div class="flex items-start gap-3">
      <span
        class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-pill"
        :class="notification.is_read ? 'bg-surface-muted text-ink-soft' : 'bg-accent-soft text-accent'"
        aria-hidden="true"
      >
        <BaseIcon :name="iconName" size="sm" />
      </span>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span v-if="!notification.is_read" class="inline-block h-2 w-2 rounded-pill bg-accent" aria-hidden="true" />
          <span class="sr-only">{{ notification.is_read ? '已读' : '未读' }}</span>
          <span class="text-caption text-ink-faint">{{ typeLabel }}</span>
          <time class="tabular text-caption text-ink-faint" :datetime="toDateTimeAttr(notification.created_at)">{{ formatDateTime(notification.created_at) }}</time>
        </div>
        <p class="mt-1 break-words text-small font-medium text-ink">
          <NuxtLink
            v-if="notification.link"
            :to="notification.link"
            class="rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:shadow-focus"
            @click.prevent="emit('open', notification)"
          >{{ notification.title }}</NuxtLink>
          <span v-else>{{ notification.title }}</span>
        </p>
        <p v-if="notification.content" class="mt-1 break-words text-small text-ink-soft">
          <span v-if="actorName" class="text-ink">{{ actorName }}：</span>{{ notification.content }}
        </p>
      </div>
    </div>

    <div v-if="!notification.is_read" class="flex justify-end">
      <BaseButton variant="ghost" size="sm" :disabled="updating" @click="emit('read', notification.id)">
        {{ updating ? '处理中…' : '标记已读' }}
      </BaseButton>
    </div>
  </BaseCard>
</template>
