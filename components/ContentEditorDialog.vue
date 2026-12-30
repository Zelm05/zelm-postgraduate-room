// v3 V2（D-037）：三类内容（日记 / 资料 / 项目作品）的新建与编辑弹窗；v6 D-044：弹窗居中 + 内容超高可滚，新建日记可预填日期（prefillDate）。
// 表单字段随 type 切换；localStorage 草稿自动保存（防抖 500ms）+ 恢复提示；提交成功后清除草稿并通知父级刷新。
<script setup lang="ts">
import type { DiarySummary, WeatherOption, ResourceItem, SubjectOption, WorkItem } from '~/types/content'
import { useContentDraft, type ContentDraftType } from '~/composables/useContentDraft'
import type { UploadedAttachment } from '~/composables/useAttachmentUpload'
import { appendAttachmentMarkers, parseContentAttachments, type ContentAttachment } from '~/utils/attachments'

type ContentKind = 'diary' | 'resource' | 'work'
type EditableItem = DiarySummary | ResourceItem | WorkItem

const props = withDefaults(defineProps<{
  type: ContentKind
  mode: 'create' | 'edit'
  item?: EditableItem | null
  weather?: WeatherOption[]
  subjects?: SubjectOption[]
  prefillDate?: string
}>(), {
  item: null,
  weather: () => [],
  subjects: () => [],
  prefillDate: '',
})

const emit = defineEmits<{
  (e: 'saved', payload: { type: ContentKind; item: EditableItem; created: boolean }): void
  (e: 'close'): void
}>()

const user = useAuthUser()
const titleId = computed(() => 'content-editor-title-' + props.type)

type EditorForm = {
  title: string
  date: string
  weather: string
  content: string
  subject: string
  url: string
  tags: string
  description: string
  cover: string
  published: boolean
  is_public: boolean
}

function todayLocal(): string {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return d.getFullYear() + '-' + m + '-' + day
}

const EMPTY_FORM: EditorForm = {
  title: '', date: '', weather: 'sunny', content: '', subject: 'politics', url: '', tags: '',
  description: '', cover: '', published: true, is_public: false,
}

function initialForm(): EditorForm {
  const item = props.item
  if (props.type === 'diary') {
    const d = item as DiarySummary | null
    return {
      ...EMPTY_FORM,
      title: d?.title ?? '',
      date: d?.date ?? (props.prefillDate || todayLocal()),
      weather: d?.weather ?? 'sunny',
      content: d?.content ?? '',
      published: d ? d.published === 1 : true,
      is_public: d ? d.is_public === 1 : false,
    }
  }
  if (props.type === 'resource') {
    const r = item as ResourceItem | null
    return {
      ...EMPTY_FORM,
      subject: r?.subject ?? (props.subjects[0]?.value ?? 'politics'),
      title: r?.title ?? '',
      url: r?.url ?? '',
      tags: r?.tags?.join(', ') ?? '',
      published: r ? r.published === 1 : true,
      is_public: r ? r.is_public === 1 : false,
    }
  }
  const w = item as WorkItem | null
  return {
    ...EMPTY_FORM,
    title: w?.title ?? '',
    description: w?.description ?? '',
    cover: w?.cover ?? '',
    tags: w?.tags?.join(', ') ?? '',
    published: w ? w.published === 1 : true,
    is_public: w ? w.is_public === 1 : false,
  }
}

const draftId = computed<number | string | null>(() => {
  if (props.mode === 'create' || !props.item) return null
  return props.item.id
})
const draftUserId = computed(() => user.value?.id ?? 0)

const draft = useContentDraft<EditorForm>({
  type: props.type as ContentDraftType,
  userId: draftUserId,
  id: draftId,
  initial: initialForm,
})
const form = draft.form

const formError = ref('')
// 出错字段（m14200 D3）：用于把 role=alert 与对应输入框 aria-invalid / aria-describedby 关联
const errorField = ref<'title' | 'content' | 'url' | ''>('')
const submitting = ref(false)

// v6 D-044：本次新上传的附件；编辑已有内容时，原有附件标记行从正文末尾解析出来展示。
const attachments = ref<UploadedAttachment[]>([])
const resourceUploads = ref<UploadedAttachment[]>([])
const initialParsed = (() => {
  const item = props.item
  if (!item || props.mode !== 'edit') return { body: '', attachments: [] as ContentAttachment[] }
  const raw = props.type === 'diary' ? (item as DiarySummary).content : props.type === 'work' ? (item as WorkItem).description : ''
  return parseContentAttachments(raw || '')
})()

watch(resourceUploads, (list, prev) => {
  if (list.length > (prev?.length ?? 0)) form.value.url = list[list.length - 1]!.url
}, { flush: 'sync' })

const headingText = computed(() => {
  const kind = props.type === 'diary' ? '日记' : props.type === 'resource' ? '资料' : '项目作品'
  if (props.mode === 'edit') return '编辑' + kind
  if (props.type === 'diary') return '写日记'
  if (props.type === 'resource') return '添加资料'
  return '添加项目作品'
})
const submitText = computed(() => (props.mode === 'create' ? '发布' : '保存修改'))

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string }; message?: string }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

function splitTags(value: string): string[] {
  return value.split(/[,，\s]+/).map((s) => s.trim()).filter(Boolean)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && !submitting.value) emit('close')
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

async function submit() {
  if (submitting.value) return
  formError.value = ''
  errorField.value = ''
  const f = form.value
  submitting.value = true
  try {
    if (props.type === 'diary') {
      const body = {
        title: String(f.title ?? '').trim(),
        date: String(f.date ?? '').trim(),
        weather: String(f.weather ?? ''),
        content: appendAttachmentMarkers(String(f.content ?? '').trim(), attachments.value),
        published: f.published ? 1 : 0,
        is_public: f.is_public ? 1 : 0,
      }
      if (!body.title) { formError.value = '标题不能为空'; errorField.value = 'title'; return }
      if (!String(f.content ?? '').trim() && !attachments.value.length) { formError.value = '正文不能为空'; errorField.value = 'content'; return }
      const res = props.mode === 'create'
        ? await $fetch<{ data: DiarySummary }>('/api/diaries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
        : await $fetch<{ data: DiarySummary }>('/api/diaries/' + encodeURIComponent((props.item as DiarySummary).slug), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body })
      draft.finish()
      emit('saved', { type: 'diary', item: res.data, created: props.mode === 'create' })
    } else if (props.type === 'resource') {
      const body = {
        subject: String(f.subject ?? ''),
        title: String(f.title ?? '').trim(),
        url: String(f.url ?? '').trim(),
        tags: splitTags(String(f.tags ?? '')),
        published: f.published ? 1 : 0,
        is_public: f.is_public ? 1 : 0,
      }
      if (!body.title) { formError.value = '标题不能为空'; errorField.value = 'title'; return }
      if (!body.url) { formError.value = '链接不能为空'; errorField.value = 'url'; return }
      const res = props.mode === 'create'
        ? await $fetch<{ data: ResourceItem }>('/api/resources', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
        : await $fetch<{ data: ResourceItem }>('/api/resources/' + (props.item as ResourceItem).id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body })
      draft.finish()
      emit('saved', { type: 'resource', item: res.data, created: props.mode === 'create' })
    } else {
      const body = {
        title: String(f.title ?? '').trim(),
        description: appendAttachmentMarkers(String(f.description ?? '').trim(), attachments.value),
        cover: String(f.cover ?? '').trim(),
        tags: splitTags(String(f.tags ?? '')),
        published: f.published ? 1 : 0,
        is_public: f.is_public ? 1 : 0,
      }
      if (!body.title) { formError.value = '标题不能为空'; errorField.value = 'title'; return }
      const res = props.mode === 'create'
        ? await $fetch<{ data: WorkItem }>('/api/works', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
        : await $fetch<{ data: WorkItem }>('/api/works/' + (props.item as WorkItem).id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body })
      draft.finish()
      emit('saved', { type: 'work', item: res.data, created: props.mode === 'create' })
    }
  } catch (error) {
    formError.value = apiMessage(error, '保存失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}

function formatSavedAt(ts: number): string {
  const d = new Date(ts)
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const ss = String(d.getSeconds()).padStart(2, '0')
  return hh + ':' + mm + ':' + ss
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-overlay/65 p-4" role="presentation">
    <div
      class="max-h-[calc(100vh-4rem)] w-full max-w-2xl overflow-y-auto rounded-xl border border-border-glass/20 bg-surface p-4 shadow-lg md:p-6"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
    >
      <div class="flex items-start justify-between gap-4">
        <h2 :id="titleId" class="font-serif text-h2 text-ink">{{ headingText }}</h2>
        <BaseButton variant="ghost" size="sm" :disabled="submitting" aria-label="关闭" @click="emit('close')">
          <BaseIcon name="close" size="sm" />
        </BaseButton>
      </div>

      <p v-if="draft.hasSavedDraft.value" role="status" class="mt-4 flex flex-wrap items-center gap-3 rounded-md bg-accent-soft px-4 py-2 text-small text-ink">
        <span>发现本地草稿{{ draft.savedAt.value ? '（' + formatSavedAt(draft.savedAt.value) + ' 保存）' : '' }}，可以恢复上次填写的内容。</span>
        <BaseButton variant="primary" size="sm" @click="draft.restore()">恢复草稿</BaseButton>
        <BaseButton variant="ghost" size="sm" @click="draft.discard()">忽略</BaseButton>
      </p>

      <p class="mt-2 text-caption text-ink-faint">草稿只保存在本机浏览器，不会上传服务器。</p>

      <form class="mt-4 flex flex-col gap-4" novalidate @submit.prevent="submit">
        <template v-if="type === 'diary'">
          <div class="flex flex-col gap-1">
            <label for="content-editor-title" class="text-small font-medium text-ink">标题</label>
            <input id="content-editor-title" v-model="form.title" type="text" maxlength="80" :aria-invalid="errorField === 'title' ? 'true' : undefined" :aria-describedby="errorField === 'title' ? 'content-editor-error' : undefined" class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus">
          </div>
          <div class="flex flex-wrap gap-4">
            <div class="flex min-w-0 flex-1 flex-col gap-1">
              <label for="content-editor-date" class="text-small font-medium text-ink">日期</label>
              <input id="content-editor-date" v-model="form.date" type="date" class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus">
            </div>
            <div class="flex min-w-0 flex-1 flex-col gap-1">
              <label for="content-editor-weather" class="text-small font-medium text-ink">天气</label>
              <select id="content-editor-weather" v-model="form.weather" class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus">
                <option v-for="m in weather" :key="m.value" :value="m.value">{{ m.label }}</option>
              </select>
            </div>
          </div>
          <div class="flex flex-col gap-1">
            <label for="content-editor-content" class="text-small font-medium text-ink">正文</label>
            <textarea id="content-editor-content" v-model="form.content" rows="8" maxlength="5000" :aria-invalid="errorField === 'content' ? 'true' : undefined" :aria-describedby="errorField === 'content' ? 'content-editor-error' : undefined" class="w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus" />
          </div>
          <div v-if="initialParsed.attachments.length" class="flex flex-wrap gap-2">
            <ContentAttachments :attachments="initialParsed.attachments" />
          </div>
          <AttachmentDropzone v-model="attachments" kind="diary" label="附件（可选）" hint="图片按缩略图展示，其他文件以链接展示。" />
        </template>

        <template v-else-if="type === 'resource'">
          <div class="flex flex-col gap-1">
            <label for="content-editor-title" class="text-small font-medium text-ink">标题</label>
            <input id="content-editor-title" v-model="form.title" type="text" maxlength="80" :aria-invalid="errorField === 'title' ? 'true' : undefined" :aria-describedby="errorField === 'title' ? 'content-editor-error' : undefined" class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus">
          </div>
          <div class="flex flex-wrap gap-4">
            <div class="flex min-w-0 flex-1 flex-col gap-1">
              <label for="content-editor-subject" class="text-small font-medium text-ink">科目</label>
              <select id="content-editor-subject" v-model="form.subject" class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus">
                <option v-for="s in subjects" :key="s.value" :value="s.value">{{ s.label }}</option>
              </select>
            </div>
            <div class="flex min-w-0 flex-1 flex-col gap-1">
              <label for="content-editor-tags" class="text-small font-medium text-ink">标签（逗号分隔）</label>
              <input id="content-editor-tags" v-model="form.tags" type="text" maxlength="200" class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus">
            </div>
          </div>
          <div class="flex flex-col gap-1">
            <label for="content-editor-url" class="text-small font-medium text-ink">链接（http(s) 或站内相对路径）</label>
            <input id="content-editor-url" v-model="form.url" type="text" maxlength="500" :aria-invalid="errorField === 'url' ? 'true' : undefined" :aria-describedby="errorField === 'url' ? 'content-editor-error' : undefined" class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus">
          </div>
          <AttachmentDropzone v-model="resourceUploads" kind="resource" label="上传资料文件（可选，上传后自动填入链接）" />
        </template>

        <template v-else>
          <div class="flex flex-col gap-1">
            <label for="content-editor-title" class="text-small font-medium text-ink">标题</label>
            <input id="content-editor-title" v-model="form.title" type="text" maxlength="80" :aria-invalid="errorField === 'title' ? 'true' : undefined" :aria-describedby="errorField === 'title' ? 'content-editor-error' : undefined" class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus">
          </div>
          <div class="flex flex-col gap-1">
            <label for="content-editor-description" class="text-small font-medium text-ink">描述</label>
            <textarea id="content-editor-description" v-model="form.description" rows="4" maxlength="2000" class="w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus" />
          </div>
          <div v-if="initialParsed.attachments.length" class="flex flex-wrap gap-2">
            <ContentAttachments :attachments="initialParsed.attachments" />
          </div>
          <AttachmentDropzone v-model="attachments" kind="work" label="附件（可选）" />
          <div class="flex flex-wrap gap-4">
            <div class="flex min-w-0 flex-1 flex-col gap-1">
              <label for="content-editor-cover" class="text-small font-medium text-ink">封面（可留空）</label>
              <input id="content-editor-cover" v-model="form.cover" type="text" maxlength="500" class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus">
            </div>
            <div class="flex min-w-0 flex-1 flex-col gap-1">
              <label for="content-editor-tags" class="text-small font-medium text-ink">标签（逗号分隔）</label>
              <input id="content-editor-tags" v-model="form.tags" type="text" maxlength="200" class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus">
            </div>
          </div>
        </template>

        <fieldset class="flex flex-wrap items-center gap-6">
          <legend class="sr-only">发布与可见性</legend>
          <label class="inline-flex min-h-touch cursor-pointer items-center gap-2 text-small text-ink">
            <input v-model="form.published" type="checkbox" class="h-4 w-4 accent-accent">
            发布（取消勾选保存为草稿）
          </label>
          <label class="inline-flex min-h-touch cursor-pointer items-center gap-2 text-small text-ink">
            <input v-model="form.is_public" type="checkbox" class="h-4 w-4 accent-accent">
            公开到名片页与公开广场
          </label>
        </fieldset>

        <p v-if="formError" id="content-editor-error" role="alert" class="rounded-md border border-danger px-4 py-2 text-small text-danger">{{ formError }}</p>

        <div class="flex flex-wrap items-center gap-3">
          <BaseButton type="submit" variant="primary" :disabled="submitting">
            <BaseIcon name="check" size="sm" />
            {{ submitting ? '保存中…' : submitText }}
          </BaseButton>
          <BaseButton variant="secondary" :disabled="submitting" @click="emit('close')">取消</BaseButton>
        </div>
      </form>
    </div>
  </div>
</template>