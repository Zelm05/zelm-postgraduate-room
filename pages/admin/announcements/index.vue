<script setup lang="ts">
// 公告管理（阶段 6）：站长 + 管理员可管理站点公告；列表含停用公告，表单校验与服务端一致（标题 1–80 / 正文 1–1000）
import type { AnnouncementAdminItem } from '~/types/content'
import { ADMIN_ANNOUNCEMENT_CONTENT_MAX, ADMIN_ANNOUNCEMENT_TITLE_MAX } from '~/constants/admin'
import { BRAND_NAME } from '~/constants/site-config'
import { formatDateTime } from '~/utils/format'

definePageMeta({
  middleware: 'auth',
  requiresAuth: true,
  requiresAdmin: true,
})

const auth = useAuth()
const requestFetch = useRequestFetch()

const listAsync = useAsyncData<AnnouncementAdminItem[]>(
  'admin-announcements',
  async () => {
    if (!auth.user.value) return []
    const res = await requestFetch<{ data: { items: AnnouncementAdminItem[] } }>('/api/admin/announcements')
    return res.data.items
  },
  { default: () => [] },
)

if (import.meta.server && auth.user.value) await listAsync

const { data: listData, status: listStatus, error: listError, refresh } = listAsync
const items = ref<AnnouncementAdminItem[]>([])
watch(listData, (value) => { items.value = [...(value ?? [])] }, { immediate: true })

const form = reactive({ id: 0, title: '', content: '', pinned: false, active: true })
const errors = reactive<{ title?: string; content?: string }>({})
const formError = ref('')
const actionError = ref('')
const actionNotice = ref('')
const saving = ref(false)
const pendingId = ref<number | null>(null)
const confirmingId = ref<number | null>(null)

const editing = computed(() => form.id > 0)

const pageState = computed<'error' | 'loading' | 'empty' | 'ready'>(() => {
  if (listError.value) return 'error'
  if (listStatus.value === 'pending') return 'loading'
  if (!items.value.length) return 'empty'
  return 'ready'
})

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string }; message?: string }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

function retry() {
  listError.value = null
  refresh()
}

function clearErrors() {
  errors.title = undefined
  errors.content = undefined
  formError.value = ''
}

function startCreate() {
  form.id = 0
  form.title = ''
  form.content = ''
  form.pinned = false
  form.active = true
  clearErrors()
  actionError.value = ''
  actionNotice.value = ''
}

function startEdit(item: AnnouncementAdminItem) {
  form.id = item.id
  form.title = item.title
  form.content = item.content
  form.pinned = item.pinned
  form.active = item.active
  clearErrors()
  actionError.value = ''
  actionNotice.value = ''
}

function validate(): boolean {
  clearErrors()
  const titleLen = Array.from(form.title.trim()).length
  const contentLen = Array.from(form.content.trim()).length
  if (titleLen < 1 || titleLen > ADMIN_ANNOUNCEMENT_TITLE_MAX) {
    errors.title = '标题需为 1–' + ADMIN_ANNOUNCEMENT_TITLE_MAX + ' 个字符'
  }
  if (contentLen < 1 || contentLen > ADMIN_ANNOUNCEMENT_CONTENT_MAX) {
    errors.content = '正文需为 1–' + ADMIN_ANNOUNCEMENT_CONTENT_MAX + ' 个字符'
  }
  if (errors.title || errors.content) {
    formError.value = '请先修正标红的字段。'
    return false
  }
  return true
}

async function submit() {
  if (saving.value) return
  actionError.value = ''
  actionNotice.value = ''
  if (!validate()) return
  saving.value = true
  const isEdit = editing.value
  const payload = {
    title: form.title.trim(),
    content: form.content.trim(),
    pinned: form.pinned ? 1 : 0,
    active: form.active ? 1 : 0,
  }
  try {
    const res = await $fetch<{ data: AnnouncementAdminItem }>(
      isEdit ? '/api/admin/announcements/' + form.id + '/update' : '/api/admin/announcements',
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload },
    )
    await refresh()
    actionNotice.value = (isEdit ? '已更新公告「' : '已新增公告「') + res.data.title + '」'
    startCreate()
  } catch (error) {
    actionError.value = apiMessage(error, '保存失败，请稍后重试')
  } finally {
    saving.value = false
  }
}

async function toggleActive(item: AnnouncementAdminItem) {
  if (pendingId.value !== null) return
  actionError.value = ''
  actionNotice.value = ''
  pendingId.value = item.id
  try {
    await $fetch('/api/admin/announcements/' + item.id + '/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {},
    })
    await refresh()
    actionNotice.value = (item.active ? '已停用公告「' : '已启用公告「') + item.title + '」'
  } catch (error) {
    actionError.value = apiMessage(error, '操作失败，请稍后重试')
  } finally {
    pendingId.value = null
  }
}

async function removeItem(item: AnnouncementAdminItem) {
  if (pendingId.value !== null) return
  confirmingId.value = null
  actionError.value = ''
  actionNotice.value = ''
  pendingId.value = item.id
  try {
    await $fetch('/api/admin/announcements/' + item.id + '/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {},
    })
    if (form.id === item.id) startCreate()
    await refresh()
    actionNotice.value = '已删除公告「' + item.title + '」'
  } catch (error) {
    actionError.value = apiMessage(error, '删除失败，请稍后重试')
  } finally {
    pendingId.value = null
  }
}

const fieldClass = 'mt-2 min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus'
const labelClass = 'text-small font-medium text-ink'

useHead({ title: computed(() => '公告管理 · 管理后台 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <div class="flex flex-col gap-6">
      <header class="relative overflow-hidden rounded-xl border border-border bg-surface p-6 md:p-8">
        <div class="mesh-bg dot-pattern pointer-events-none absolute inset-0 -z-10 rounded-xl opacity-70" aria-hidden="true" />
        <p class="inline-flex items-center gap-2 text-caption font-medium uppercase tracking-wide text-accent">
          <BaseIcon name="shield" size="sm" />
          管理后台 · 公告管理
        </p>
        <h1 class="mt-2 font-serif text-h1 text-ink">公告管理</h1>
        <p class="mt-2 max-w-prose text-body text-ink-soft">
          发布、编辑、启停与删除站点公告；启用中的公告会显示在全站顶部公告区，停用的公告只有管理员可见。
        </p>
        <div class="mt-4 flex flex-wrap items-center gap-2">
          <BaseButton variant="secondary" size="sm" to="/admin">
            <BaseIcon name="arrow-left" size="sm" />
            返回管理后台
          </BaseButton>
          <BaseTag>{{ auth.user.value?.role === 'owner' ? '当前身份：站长' : '当前身份：管理员' }}</BaseTag>
        </div>
      </header>

      <p v-if="actionError" role="alert" class="rounded-md border border-danger px-4 py-2 text-small text-danger">{{ actionError }}</p>
      <p v-if="actionNotice" role="status" class="rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ actionNotice }}</p>

      <section aria-labelledby="announcement-form-heading">
        <BaseCard class="p-4 md:p-6">
          <h2 id="announcement-form-heading" class="font-serif text-h2 text-ink">{{ editing ? '编辑公告' : '新增公告' }}</h2>
          <form novalidate class="mt-4 flex flex-col gap-5" @submit.prevent="submit">
            <div>
              <label for="announcement-title" :class="labelClass">标题</label>
              <input
                id="announcement-title"
                v-model="form.title"
                type="text"
                :maxlength="ADMIN_ANNOUNCEMENT_TITLE_MAX"
                :class="fieldClass"
                :aria-invalid="!!errors.title"
                aria-describedby="announcement-title-hint"
              >
              <p id="announcement-title-hint" class="mt-1 text-caption text-ink-soft">1–{{ ADMIN_ANNOUNCEMENT_TITLE_MAX }} 个字符。</p>
              <p v-if="errors.title" class="mt-1 text-caption text-danger" role="alert">{{ errors.title }}</p>
            </div>
            <div>
              <label for="announcement-content" :class="labelClass">正文</label>
              <textarea
                id="announcement-content"
                v-model="form.content"
                rows="4"
                :maxlength="ADMIN_ANNOUNCEMENT_CONTENT_MAX"
                :class="fieldClass"
                :aria-invalid="!!errors.content"
                aria-describedby="announcement-content-hint"
              />
              <p id="announcement-content-hint" class="mt-1 text-caption text-ink-soft">1–{{ ADMIN_ANNOUNCEMENT_CONTENT_MAX }} 个字符。</p>
              <p v-if="errors.content" class="mt-1 text-caption text-danger" role="alert">{{ errors.content }}</p>
            </div>
            <div class="flex flex-wrap items-center gap-6">
              <label for="announcement-pinned" class="flex items-center gap-2 text-small font-medium text-ink">
                <input id="announcement-pinned" v-model="form.pinned" type="checkbox" class="min-h-touch min-w-touch accent-accent">
                置顶
              </label>
              <label for="announcement-active" class="flex items-center gap-2 text-small font-medium text-ink">
                <input id="announcement-active" v-model="form.active" type="checkbox" class="min-h-touch min-w-touch accent-accent">
                启用（前台显示）
              </label>
            </div>
            <p v-if="formError" class="rounded-md border border-danger px-4 py-2 text-small text-danger" role="alert">{{ formError }}</p>
            <div class="flex flex-wrap items-center gap-3">
              <BaseButton type="submit" :disabled="saving">
                <BaseIcon name="check" size="sm" />
                {{ saving ? '保存中…' : editing ? '保存修改' : '发布公告' }}
              </BaseButton>
              <BaseButton v-if="editing" variant="secondary" :disabled="saving" @click="startCreate">取消编辑</BaseButton>
              <span v-if="editing" class="text-caption text-ink-faint">正在编辑 #{{ form.id }}</span>
            </div>
          </form>
        </BaseCard>
      </section>

      <section aria-labelledby="announcement-list-heading" class="flex flex-col gap-4">
        <h2 id="announcement-list-heading" class="font-serif text-h2 text-ink">全部公告</h2>

        <ErrorState v-if="pageState === 'error'" preset="E-1" heading="公告管理" @retry="retry" />

        <div v-else-if="pageState === 'loading'" role="status" aria-busy="true">
          <span class="sr-only">加载中</span>
          <div class="space-y-4" aria-hidden="true">
            <SkeletonCard v-for="n in 3" :key="n" :media="false" :rows="3" />
          </div>
        </div>

        <template v-else-if="pageState === 'empty'">
          <EmptyState variant="sheet" title="还没有公告" description="" />
        </template>

        <template v-else>
          <p class="text-caption text-ink-faint">共 {{ items.length }} 条</p>
          <ul class="grid gap-4 lg:grid-cols-2">
            <BaseCard as="li" v-for="item in items" :key="item.id" class="flex flex-col gap-3 p-4 md:p-5">
              <div class="flex flex-wrap items-center gap-2">
                <BaseTag :class="item.active ? 'bg-accent text-on-accent' : ''">{{ item.active ? '启用中' : '已停用' }}</BaseTag>
                <BaseTag v-if="item.pinned">置顶</BaseTag>
                <span class="text-caption text-ink-faint">#{{ item.id }} · 更新于 {{ formatDateTime(item.updated_at) }}</span>
              </div>
              <h3 class="break-words font-medium text-ink">{{ item.title }}</h3>
              <p class="break-words text-small text-ink-soft">{{ item.content }}</p>

              <div class="mt-auto flex flex-wrap items-center gap-2">
                <BaseButton variant="ghost" size="sm" :disabled="pendingId === item.id" @click="startEdit(item)">
                  <BaseIcon name="edit" size="sm" />
                  编辑
                </BaseButton>
                <BaseButton variant="secondary" size="sm" :disabled="pendingId === item.id" @click="toggleActive(item)">
                  <BaseIcon :name="item.active ? 'ban' : 'check'" size="sm" />
                  {{ item.active ? '停用' : '启用' }}
                </BaseButton>
                <template v-if="confirmingId !== item.id">
                  <BaseButton variant="ghost" size="sm" :disabled="pendingId === item.id" @click="confirmingId = item.id">
                    <BaseIcon name="trash" size="sm" />
                    删除
                  </BaseButton>
                </template>
                <template v-else>
                  <span class="text-caption text-danger">确认删除这条公告？删除后不可恢复。</span>
                  <BaseButton variant="danger" size="sm" :disabled="pendingId === item.id" @click="removeItem(item)">
                    {{ pendingId === item.id ? '处理中…' : '确认删除' }}
                  </BaseButton>
                  <BaseButton variant="secondary" size="sm" :disabled="pendingId === item.id" @click="confirmingId = null">取消</BaseButton>
                </template>
              </div>
            </BaseCard>
          </ul>
        </template>
      </section>
    </div>
  </BaseContainer>
</template>
