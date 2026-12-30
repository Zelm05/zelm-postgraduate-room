<script setup lang="ts">
// 会话列表条目（IA v2 §4.6 / D-031）：按钮整行可点；未读用计数角标 + sr-only 文案
import type { ConversationItem as Conversation } from '~/types/content'
import { formatDateTime } from '~/utils/format'
import { ROUTES, userProfilePath } from '~/constants/routes'

const props = defineProps<{
  conversation: Conversation
  active?: boolean
}>()

const emit = defineEmits<{ (e: 'select', conversationId: number): void }>()

const peerName = computed(() => props.conversation.peer?.nickname || '未知用户')
const preview = computed(() => {
  const msg = props.conversation.last_message
  if (!msg) return props.conversation.is_virtual ? '还没有消息，打个招呼吧' : '还没有消息'
  const text = msg.body.length > 28 ? msg.body.slice(0, 28) + '…' : msg.body
  return text
})
const timeText = computed(() => {
  const t = props.conversation.last_message_at || props.conversation.created_at
  return formatDateTime(t)
})
const badgeLabel = computed(() => {
  const n = props.conversation.unread_count
  if (n <= 0) return ''
  return n > 99 ? '未读 99+' : '未读 ' + n + ' 条'
})

// v9 D-047：peer 头像可点进名片（自己进我的主页）；头像链接在按钮外，不嵌套
const user = useAuthUser()
const peerId = computed(() => props.conversation.peer?.id ?? Math.abs(props.conversation.id))
const peerPath = computed(() =>
  user.value && user.value.id === peerId.value ? ROUTES.me : userProfilePath(peerId.value),
)
</script>

<template>
  <li
    class="flex w-full items-start gap-3 rounded-lg border p-3 transition-colors"
    :class="active ? 'border-accent bg-accent-soft' : 'border-border bg-surface'"
  >
    <AppSmartLink :to="peerPath" :aria-label="'查看 ' + peerName + ' 的名片'" class="shrink-0 rounded-full focus-visible:outline-none focus-visible:shadow-focus">
      <BaseAvatar :name="peerName" :src="conversation.peer?.avatar_url" size="md" />
    </AppSmartLink>
    <button
      type="button"
      class="flex min-w-0 flex-1 items-start gap-0 rounded-md text-left focus-visible:outline-none focus-visible:shadow-focus"
      :aria-current="active ? 'true' : undefined"
      @click="emit('select', conversation.id)"
    >
      <span class="min-w-0 flex-1">
        <span class="flex items-center justify-between gap-2">
          <span class="truncate text-small font-medium text-ink">{{ peerName }}</span>
          <time class="tabular shrink-0 text-caption text-ink-faint">{{ timeText }}</time>
        </span>
        <span class="mt-1 flex items-center justify-between gap-2">
          <span class="truncate text-caption text-ink-soft">{{ preview }}</span>
          <span
            v-if="conversation.unread_count > 0"
            class="tabular inline-flex min-w-5 shrink-0 items-center justify-center rounded-pill bg-accent px-2 text-caption font-semibold text-on-accent"
            :aria-label="badgeLabel"
          >{{ conversation.unread_count > 99 ? '99+' : conversation.unread_count }}</span>
        </span>
      </span>
    </button>
  </li>
</template>
