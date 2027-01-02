<script setup lang="ts">
// 公共空间 · 帖子详情（IA v2 §4.3 / D-030）：正文 + 点赞/收藏（就地更新）+ 评论列表 + 评论输入
// 取数：GET /api/posts/:id 与 GET /api/posts/:id/comments；未命中（不存在/已下架）→ HTTP 404 + D-3
import type { PostCommentItem as PostComment, PostDetail } from '~/types/content'
import { POST_COMMENT_MAX } from '~/constants/community'
import { openAuthDialog } from '~/composables/useAuthDialog'
import { BRAND_NAME } from '~/constants/site-config'
import { formatDateTime, toDateTimeAttr } from '~/utils/format'
import { parseContentAttachments } from '~/utils/attachments'

definePageMeta({
  key: (route) => route.fullPath,
})

type PostResult = { found: true; post: PostDetail } | { found: false; post: null }

const route = useRoute()
const id = computed(() => String(route.params.id ?? ''))
const requestFetch = useRequestFetch()
const user = useAuthUser()
const loggedIn = computed(() => !!user.value)

function isNotFound(e: unknown): boolean {
  if (!e || typeof e !== 'object') return false
  const err = e as { statusCode?: number; status?: number; response?: { status?: number }; data?: { statusCode?: number } }
  return err.statusCode === 404 || err.status === 404 || err.response?.status === 404 || err.data?.statusCode === 404
}

const postAsync = useAsyncData<PostResult>(
  () => 'community-post-' + id.value + '-' + (loggedIn.value ? 'u' : 'g'),
  async () => {
    try {
      const res = await requestFetch<{ data: PostDetail }>('/api/posts/' + encodeURIComponent(id.value))
      return { found: true, post: res.data } as PostResult
    } catch (e) {
      if (isNotFound(e)) return { found: false, post: null } as PostResult
      throw e
    }
  },
  { default: () => ({ found: false, post: null }) as PostResult },
)

type CommentsResult = { found: boolean; items: PostComment[] }

const commentsAsync = useAsyncData<CommentsResult>(
  () => 'community-comments-' + id.value,
  async () => {
    try {
      const res = await requestFetch<{ data: { items: PostComment[] } }>('/api/posts/' + encodeURIComponent(id.value) + '/comments')
      return { found: true, items: res.data.items }
    } catch (e) {
      if (isNotFound(e)) return { found: false, items: [] }
      throw e
    }
  },
  { default: () => ({ found: false, items: [] }) },
)

if (import.meta.server) await Promise.all([postAsync, commentsAsync])

const { data: postResult, status: postStatus, error: postError, refresh: refreshPost } = postAsync
const { data: commentsData, status: commentsStatus, error: commentsError, refresh: refreshComments } = commentsAsync

const post = computed<PostDetail | null>(() => postResult.value?.post ?? null)
const parsedContent = computed(() => parseContentAttachments(post.value?.content || ''))
const isOwner = computed(() => user.value?.role === 'owner')
const pinPending = ref(false)

async function togglePin() {
  if (!post.value || pinPending.value) return
  pinPending.value = true
  actionError.value = ''
  try {
    const next = post.value.pinned ? 0 : 1
    const res = await $fetch<{ data: { id: number; pinned: boolean } }>('/api/posts/' + post.value.id + '/pin', { method: 'POST', body: { pinned: next } })
    post.value.pinned = res.data.pinned
  } catch (e) {
    const data = (e as { data?: { message?: string } })?.data
    actionError.value = data?.message || '操作失败，请稍后再试'
  } finally {
    pinPending.value = false
  }
}
const comments = ref<PostComment[]>([])
watch(commentsData, (value) => { comments.value = value?.items ? [...value.items] : [] }, { immediate: true })

const postState = computed<'error' | 'missing' | 'loading' | 'ready'>(() => {
  if (postError.value) return 'error'
  if (postStatus.value === 'pending') return 'loading'
  if (!postResult.value?.found || !post.value) return 'missing'
  return 'ready'
})

const commentsState = computed<'error' | 'loading' | 'ready'>(() => {
  if (commentsError.value) return 'error'
  if (commentsStatus.value === 'pending') return 'loading'
  return 'ready'
})

const event = useRequestEvent()
if (import.meta.server && postState.value === 'missing' && event) setResponseStatus(event, 404)

function retryPost() {
  postError.value = null
  refreshPost()
  commentsError.value = null
  refreshComments()
}

// —— 点赞 / 收藏（已登录调 POST 并就地更新；未登录引导登录）——
const likePending = ref(false)
const favoritePending = ref(false)
const actionError = ref('')

function requireLogin(): boolean {
  if (loggedIn.value) return true
  openAuthDialog('login', route.fullPath)
  return false
}

async function toggleLike() {
  if (!post.value || likePending.value || !requireLogin()) return
  if (!post.value) return
  likePending.value = true
  actionError.value = ''
  const current = post.value
  try {
    const res = await $fetch<{ data: { liked: boolean; like_count: number } }>('/api/posts/' + current.id + '/like', { method: 'POST' })
    current.liked = res.data.liked
    current.like_count = res.data.like_count
  } catch (e) {
    const data = (e as { data?: { message?: string } })?.data
    actionError.value = data?.message || '操作失败，请稍后再试'
  } finally {
    likePending.value = false
  }
}

async function toggleFavorite() {
  if (!post.value || favoritePending.value || !requireLogin()) return
  if (!post.value) return
  favoritePending.value = true
  actionError.value = ''
  const current = post.value
  try {
    const res = await $fetch<{ data: { favorited: boolean; favorite_count: number } }>('/api/posts/' + current.id + '/favorite', { method: 'POST' })
    current.favorited = res.data.favorited
    current.favorite_count = res.data.favorite_count
  } catch (e) {
    const data = (e as { data?: { message?: string } })?.data
    actionError.value = data?.message || '操作失败，请稍后再试'
  } finally {
    favoritePending.value = false
  }
}

// —— F4（D-055）：举报帖子 ——
const reportOpen = ref(false)
const reportReason = ref('')
const reportPending = ref(false)
const reportNotice = ref('')
const reportTargetType = ref<'post' | 'comment'>('post')
const reportTargetId = ref(0)

function openReport() {
  if (!requireLogin() || !post.value) return
  reportTargetType.value = 'post'
  reportTargetId.value = post.value.id
  reportReason.value = ''
  reportNotice.value = ''
  reportOpen.value = true
}

function openCommentReport(commentId: number) {
  if (!requireLogin()) return
  reportTargetType.value = 'comment'
  reportTargetId.value = commentId
  reportReason.value = ''
  reportNotice.value = ''
  reportOpen.value = true
}

async function submitReport() {
  if (!post.value || reportPending.value) return
  const reason = reportReason.value.trim()
  if (!reason || Array.from(reason).length > 500) { reportNotice.value = '请填写 1–500 字的举报理由'; return }
  reportPending.value = true
  reportNotice.value = ''
  try {
    await $fetch('/api/reports', { method: 'POST', body: { targetType: reportTargetType.value, targetId: reportTargetId.value, reason } })
    reportOpen.value = false
    actionError.value = '举报已提交，感谢反馈'
  } catch (e) {
    const data = (e as { data?: { message?: string } })?.data
    reportNotice.value = data?.message || '举报提交失败，请稍后再试'
  } finally {
    reportPending.value = false
  }
}

// —— 评论：提交 / 删除 ——
const commentText = ref('')
const commentError = ref('')
const commentSubmitting = ref(false)
const deletingId = ref<number | null>(null)
const commentNotice = ref('')

async function submitComment() {
  if (!post.value || commentSubmitting.value) return
  if (!loggedIn.value) { openAuthDialog('login', route.fullPath); return }
  const content = commentText.value.trim()
  if (!content) { commentError.value = '评论内容不能为空'; return }
  if (Array.from(content).length > POST_COMMENT_MAX) { commentError.value = '评论不能超过 ' + POST_COMMENT_MAX + ' 个字'; return }
  commentSubmitting.value = true
  commentError.value = ''
  commentNotice.value = ''
  try {
    const res = await $fetch<{ data: PostComment }>('/api/posts/' + post.value.id + '/comments', {
      method: 'POST',
      body: { content },
    })
    comments.value = [...comments.value, res.data]
    post.value.comment_count = post.value.comment_count + 1
    commentText.value = ''
    commentNotice.value = '评论已发表'
  } catch (e) {
    const data = (e as { data?: { message?: string } })?.data
    commentError.value = data?.message || '评论发表失败，请稍后再试'
  } finally {
    commentSubmitting.value = false
  }
}

async function deleteComment(commentId: number) {
  if (!post.value || deletingId.value !== null) return
  deletingId.value = commentId
  commentError.value = ''
  commentNotice.value = ''
  try {
    await $fetch('/api/posts/' + post.value.id + '/comments/' + commentId + '/delete', { method: 'POST' })
    const before = comments.value.length
    comments.value = comments.value.filter((c) => c.id !== commentId)
    if (comments.value.length < before) post.value.comment_count = Math.max(0, post.value.comment_count - 1)
    commentNotice.value = '评论已删除'
  } catch (e) {
    const data = (e as { data?: { message?: string } })?.data
    commentError.value = data?.message || '删除失败，请稍后再试'
  } finally {
    deletingId.value = null
  }
}

useHead({
  title: computed(() => {
    const current = post.value
    return current ? current.title + ' · 公共空间 · ' + BRAND_NAME : '公共空间 · ' + BRAND_NAME
  }),
})
</script>

<template>
  <BaseContainer class="max-w-wide">
    <ErrorState v-if="postState === 'error'" preset="E-1" heading="帖子详情" @retry="retryPost" />

    <template v-else-if="postState === 'loading'">
      <h1 class="sr-only">帖子详情</h1>
      <SkeletonPostDetail />
    </template>

    <template v-else-if="postState === 'missing'">
      <h1 class="sr-only">帖子已删除或不可见</h1>
      <EmptyState preset="D-3" />
    </template>

    <template v-else-if="post">
      <p class="py-2">
        <BaseLink to="/community" :underline="false" size="small">
          <BaseIcon name="arrow-left" size="sm" />
          返回公共空间
        </BaseLink>
      </p>

      <div class="mt-2 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div class="min-w-0">
          <article class="rounded-xl border border-border bg-surface p-4 shadow-sm md:p-6">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <h1 class="font-serif text-h1 text-ink">{{ post.title }}</h1>
              <span v-if="post.pinned" class="mt-1 flex-none rounded-pill bg-accent px-3 py-1 text-caption font-medium text-on-accent">置顶</span>
            </div>

            <div class="mt-4 flex items-start gap-3">
              <BaseAvatar :name="post.author.nickname" :src="post.author.avatar_url" size="md" />
              <div class="min-w-0 flex-1">
                <p class="text-small font-medium text-ink">{{ post.author.nickname }}</p>
                <p class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-ink-faint">
                  <time class="tabular" :datetime="toDateTimeAttr(post.created_at)">{{ formatDateTime(post.created_at) }}</time>
                  <span v-if="post.author.target_school || post.author.target_major" class="tabular">
                    · {{ [post.author.target_school, post.author.target_major].filter(Boolean).join(' · ') }}
                  </span>
                </p>
              </div>
            </div>

            <div class="mt-5">
              <BaseProse preserve-lines>
                {{ parsedContent.body }}
              </BaseProse>
              <ContentAttachments :attachments="parsedContent.attachments" />
            </div>

            <div v-if="post.tags.length" class="mt-4 flex flex-wrap gap-2">
              <BaseTag v-for="tag in post.tags" :key="tag">{{ tag }}</BaseTag>
            </div>

            <div class="mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <button
                type="button"
                class="inline-flex min-h-touch items-center gap-2 rounded-pill border px-4 text-small font-medium transition-colors focus-visible:outline-none focus-visible:shadow-focus disabled:cursor-not-allowed disabled:opacity-60"
                :class="post.liked ? 'border-accent bg-accent-soft text-accent' : 'border-border-strong bg-surface text-ink hover:bg-accent-soft'"
                :aria-pressed="post.liked ? 'true' : 'false'"
                :disabled="likePending"
                @click="toggleLike"
              >
                <BaseIcon name="heart" size="sm" />
                点赞
                <span class="tabular">{{ post.like_count }}</span>
              </button>

              <button
                type="button"
                class="inline-flex min-h-touch items-center gap-2 rounded-pill border px-4 text-small font-medium transition-colors focus-visible:outline-none focus-visible:shadow-focus disabled:cursor-not-allowed disabled:opacity-60"
                :class="post.favorited ? 'border-accent bg-accent-soft text-accent' : 'border-border-strong bg-surface text-ink hover:bg-accent-soft'"
                :aria-pressed="post.favorited ? 'true' : 'false'"
                :disabled="favoritePending"
                @click="toggleFavorite"
              >
                <BaseIcon name="bookmark" size="sm" />
                收藏
                <span class="tabular">{{ post.favorite_count }}</span>
              </button>

              <span class="tabular inline-flex items-center gap-1 text-caption text-ink-soft">
                <BaseIcon name="comment" size="sm" />
                评论
                <span>{{ post.comment_count }}</span>
              </span>

              <span class="tabular inline-flex items-center gap-1 text-caption text-ink-soft">
                <BaseIcon name="clock" size="sm" />
                阅读
                <span>{{ post.view_count }}</span>
              </span>

              <BaseButton v-if="isOwner" variant="secondary" size="sm" :disabled="pinPending" @click="togglePin">
                <BaseIcon name="shield" size="sm" />
                {{ post.pinned ? '取消置顶' : '置顶' }}
              </BaseButton>

              <BaseButton variant="ghost" size="sm" @click="openReport">
                <BaseIcon name="flag" size="sm" />
                举报
              </BaseButton>
            </div>
            <form v-if="reportOpen" class="mt-4 rounded-md border border-border bg-surface-muted p-4" @submit.prevent="submitReport">
              <label for="report-reason" class="block text-small font-medium text-ink">举报理由</label>
              <textarea
                id="report-reason"
                v-model="reportReason"
                rows="3"
                maxlength="500"
                placeholder="请说明举报原因（1–500 字）"
                class="mt-2 w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-small text-ink"
              />
              <p v-if="reportNotice" role="alert" class="mt-2 text-small text-danger">{{ reportNotice }}</p>
              <div class="mt-3 flex flex-wrap gap-2">
                <BaseButton type="submit" size="sm" :disabled="reportPending">提交举报</BaseButton>
                <BaseButton type="button" variant="secondary" size="sm" @click="reportOpen = false">取消</BaseButton>
              </div>
            </form>
            <p v-if="actionError" role="alert" class="mt-3 text-small text-danger">{{ actionError }}</p>
          </article>

          <section class="mt-8" aria-labelledby="comments-heading">
            <h2 id="comments-heading" class="font-serif text-h2 text-ink">
              评论 · <span class="tabular">{{ post.comment_count }}</span>
            </h2>

            <ErrorState v-if="commentsState === 'error'" preset="E-1" @retry="retryPost" />

            <div v-else-if="commentsState === 'loading'" role="status" aria-busy="true" class="mt-4">
              <span class="sr-only">评论加载中</span>
              <SkeletonBlock class="h-4 w-1/2" />
              <SkeletonBlock class="mt-3 h-3 w-full" />
              <SkeletonBlock class="mt-2 h-3 w-2/3" />
            </div>

            <template v-else>
              <ul v-if="comments.length" class="mt-4 space-y-4">
                <PostCommentItem
                  v-for="comment in comments"
                  :key="comment.id"
                  :comment="comment"
                  :deleting="deletingId === comment.id"
                  @delete="deleteComment"
                  @report="openCommentReport"
                />
              </ul>
              <div v-else class="mt-2">
                <EmptyState preset="C-2" />
              </div>
            </template>

            <p v-if="commentNotice" role="status" class="mt-3 text-small text-ink-soft">{{ commentNotice }}</p>

            <div v-if="loggedIn" class="mt-6">
              <PostComposer
                id="post-comment-input"
                label="写评论"
                v-model="commentText"
                :rows="3"
                :maxlength="POST_COMMENT_MAX"
                :hint="commentText.length + ' / ' + POST_COMMENT_MAX"
                :error-message="commentError"
                submit-label="发表评论"
                :submitting="commentSubmitting"
                @submit="submitComment"
              />
            </div>
            <div v-else class="mt-6 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-4">
              <p class="text-small text-ink-soft">登录后参与讨论</p>
              <BaseButton variant="primary" size="sm" @click="openAuthDialog('login', route.fullPath)">去登录</BaseButton>
            </div>
          </section>
        </div>

        <aside class="hidden lg:block" aria-label="作者信息">
          <div class="rounded-xl border border-border bg-surface p-4 shadow-sm">
            <BaseAvatar :name="post.author.nickname" :src="post.author.avatar_url" size="lg" />
            <p class="mt-3 font-serif text-h3 text-ink">{{ post.author.nickname }}</p>
            <p v-if="post.author.target_school || post.author.target_major" class="mt-1 text-caption text-ink-soft">
              {{ [post.author.target_school, post.author.target_major].filter(Boolean).join(' · ') }}
            </p>
            <p v-if="post.author.bio" class="mt-2 text-small text-ink-soft">{{ post.author.bio }}</p>
          </div>
        </aside>
      </div>
    </template>
  </BaseContainer>
</template>