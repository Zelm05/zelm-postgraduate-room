<script setup lang="ts">
// 公共空间 · 发帖（IA v3.2 §4.4 / D-041 / v5 D-043）：标题 + 正文 + 分区（学习/娱乐/生活/交流 单选）
// 需要登录（middleware/auth.ts）：未登录弹 AuthDialog 并保留 redirect=/community/new
import type { PostDetail } from '~/types/content'
import { POST_CONTENT_MAX, POST_TITLE_MAX } from '~/constants/community'
import type { UploadedAttachment } from '~/composables/useAttachmentUpload'
import { appendAttachmentMarkers } from '~/utils/attachments'
import { BRAND_NAME } from '~/constants/site-config'

definePageMeta({
  middleware: 'auth',
  requiresAuth: true,
})

const user = useAuthUser()

const title = ref('')
const content = ref('')
const attachments = ref<UploadedAttachment[]>([])
const submitting = ref(false)
const formError = ref('')
const titleError = ref('')
const contentError = ref('')
const titleInput = ref<HTMLTextAreaElement | HTMLInputElement | null>(null)
const contentInput = ref<HTMLTextAreaElement | null>(null)

const titleLength = computed(() => Array.from(title.value.trim()).length)
const contentLength = computed(() => Array.from(content.value.trim()).length)

function validate(): boolean {
  titleError.value = ''
  contentError.value = ''
  formError.value = ''
  let ok = true
  if (!titleLength.value) {
    titleError.value = '请填写标题'
    ok = false
  } else if (titleLength.value > POST_TITLE_MAX) {
    titleError.value = '标题不能超过 ' + POST_TITLE_MAX + ' 个字'
    ok = false
  }
  if (!contentLength.value && !attachments.value.length) {
    contentError.value = '请填写正文'
    ok = false
  } else if (contentLength.value > POST_CONTENT_MAX) {
    contentError.value = '正文不能超过 ' + POST_CONTENT_MAX + ' 个字'
    ok = false
  }
  return ok
}

async function submit() {
  if (submitting.value) return
  if (!validate()) {
    if (titleError.value && titleInput.value) titleInput.value.focus()
    else if (contentError.value && contentInput.value) contentInput.value.focus()
    return
  }
  submitting.value = true
  try {
    const res = await $fetch<{ data: PostDetail }>('/api/posts', {
      method: 'POST',
      body: {
        title: title.value.trim(),
        content: appendAttachmentMarkers(content.value.trim(), attachments.value),
        tags: [],
      },
    })
    await navigateTo('/community/' + res.data.id)
  } catch (e) {
    const data = (e as { data?: { message?: string; statusMessage?: string } })?.data
    formError.value = data?.message || data?.statusMessage || '发布失败，请稍后再试'
  } finally {
    submitting.value = false
  }
}

useHead({ title: computed(() => '发帖 · 公共空间 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <div class="relative mx-auto max-w-md md:max-w-2xl">
      <p class="py-2">
        <BaseLink to="/community" :underline="false" size="small">
          <BaseIcon name="arrow-left" size="sm" />
          返回公共空间
        </BaseLink>
      </p>

      <div class="relative mt-2">
        <div class="mesh-bg dot-pattern pointer-events-none absolute inset-0 -z-10 rounded-xl opacity-70" aria-hidden="true" />
        <BaseCard class="p-6 md:p-8">
          <h1 class="font-serif text-h2 text-ink">发布帖子</h1>
          <p class="mt-2 text-small text-ink-soft">
            以 <span class="font-medium text-ink">{{ user?.nickname || '同学' }}</span> 的身份发布到公共空间。
          </p>

          <form class="mt-6 space-y-5" novalidate @submit.prevent="submit">
            <div>
              <label for="post-title" class="text-small font-medium text-ink">标题</label>
              <input
                id="post-title"
                ref="titleInput"
                v-model="title"
                type="text"
                name="title"
                autocomplete="off"
                :maxlength="POST_TITLE_MAX"
                :aria-invalid="titleError ? 'true' : undefined"
                :aria-describedby="titleError ? 'post-title-error' : undefined"
                class="mt-2 min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
                placeholder="给帖子起个标题"
              />
              <div class="mt-1 flex items-start justify-between gap-3">
                <p v-if="titleError" id="post-title-error" role="alert" class="text-small text-danger">{{ titleError }}</p>
                <p class="tabular ml-auto text-caption text-ink-faint">{{ titleLength }} / {{ POST_TITLE_MAX }}</p>
              </div>
            </div>

            <div>
              <label for="post-content" class="text-small font-medium text-ink">正文</label>
              <textarea
                id="post-content"
                ref="contentInput"
                v-model="content"
                name="content"
                rows="10"
                :maxlength="POST_CONTENT_MAX"
                :aria-invalid="contentError ? 'true' : undefined"
                :aria-describedby="contentError ? 'post-content-error' : undefined"
                class="mt-2 min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
                placeholder="分享你的经验、问题或进度…"
              />
              <div class="mt-1 flex items-start justify-between gap-3">
                <p v-if="contentError" id="post-content-error" role="alert" class="text-small text-danger">{{ contentError }}</p>
                <p class="tabular ml-auto text-caption text-ink-faint">{{ contentLength }} / {{ POST_CONTENT_MAX }}</p>
              </div>
            </div>

            <AttachmentDropzone v-model="attachments" kind="post" label="附件（可选）" hint="图片按缩略图展示，其他文件以链接展示。" />

            <p v-if="formError" role="alert" class="text-small text-danger">{{ formError }}</p>

            <div class="flex flex-wrap items-center justify-end gap-3">
              <BaseButton variant="secondary" to="/community" :disabled="submitting">取消</BaseButton>
              <BaseButton variant="primary" type="submit" :disabled="submitting">
                <BaseIcon v-if="!submitting" name="send" size="sm" />
                {{ submitting ? '发布中…' : '发布' }}
              </BaseButton>
            </div>
          </form>
        </BaseCard>
      </div>
    </div>
  </BaseContainer>
</template>