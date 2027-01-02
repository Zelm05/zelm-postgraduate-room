<script setup lang="ts">
// 评论条目（DESIGN_SYSTEM §7.2 / IA v2 §4.3）：作者/时间/正文；仅 is_mine 显示删除按钮（父级先代确认）
import type { PostCommentItem as PostComment } from '~/types/content'
import { formatDateTime, toDateTimeAttr } from '~/utils/format'
import { ROUTES, userProfilePath } from '~/constants/routes'

const props = defineProps<{
  comment: PostComment
  deleting?: boolean
}>()

const user = useAuthUser()
const authorPath = computed(() =>
  user.value && user.value.id === props.comment.author.id ? ROUTES.me : userProfilePath(props.comment.author.id),
)

const emit = defineEmits<{
  (e: 'delete', commentId: number): void
  (e: 'report', commentId: number): void
}>()
</script>

<template>
  <li class="flex gap-3">
    <AppSmartLink :to="authorPath" :aria-label="'查看 ' + comment.author.nickname + ' 的主页'" class="shrink-0 self-start rounded-pill focus-visible:outline-none focus-visible:shadow-focus">
      <BaseAvatar :name="comment.author.nickname" :src="comment.author.avatar_url" size="sm" />
    </AppSmartLink>
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span class="text-small font-medium text-ink">{{ comment.author.nickname }}</span>
        <time class="tabular text-caption text-ink-faint" :datetime="toDateTimeAttr(comment.created_at)">{{ formatDateTime(comment.created_at) }}</time>
      </div>
      <p class="mt-1 whitespace-pre-line break-words text-small text-ink">{{ comment.content }}</p>
      <button
        v-if="comment.is_mine"
        type="button"
        class="mt-1 inline-flex min-h-touch items-center gap-1 rounded-sm text-caption text-danger hover:underline focus-visible:outline-none focus-visible:shadow-focus disabled:cursor-not-allowed disabled:opacity-60"
        :disabled="deleting"
        @click="emit('delete', comment.id)"
      >
        <BaseIcon name="trash" size="sm" />
        {{ deleting ? '删除中…' : '删除' }}
      </button>
      <button
        v-if="user && !comment.is_mine"
        type="button"
        class="ml-3 mt-1 inline-flex min-h-touch items-center gap-1 rounded-sm text-caption text-ink-faint hover:text-accent hover:underline focus-visible:outline-none focus-visible:shadow-focus"
        @click="emit('report', comment.id)"
      >
        <BaseIcon name="flag" size="sm" />
        举报
      </button>
    </div>
  </li>
</template>
