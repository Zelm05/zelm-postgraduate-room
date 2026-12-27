<script setup lang="ts">
// 生活记录页（v6 D-044，v10 D-048）：整页只有一本摊开的书；空书页可点击 / 键盘 Enter·Space 写日记（无可见按钮）
// 固定只显示「我的」日记（公开内容统一聚合到 /community?tab=public）；作者可编辑 / 切换公开 / 删除
import type { DiarySummary, WorkItem } from '~/types/content'
import { openAuthDialog } from '~/composables/useAuthDialog'

const config = useSiteConfig()
const requestFetch = useRequestFetch()
const user = useAuthUser()

const loggedIn = computed(() => !!user.value)

const mineAsync = useAsyncData<DiarySummary[]>(
  'life-diaries-mine',
  () => (loggedIn.value ? requestFetch<DiarySummary[]>('/api/diaries', { query: { scope: 'mine' } }) : Promise.resolve([])),
  { default: () => [], immediate: loggedIn.value },
)

if (import.meta.server && loggedIn.value) await mineAsync

const diaries = computed<DiarySummary[]>(() => mineAsync.data.value ?? [])
const diariesStatus = computed(() => mineAsync.status.value)
const diariesError = computed(() => mineAsync.error.value)

const diariesState = computed<'login' | 'error' | 'loading' | 'ready'>(() => {
  if (!loggedIn.value) return 'login'
  if (diariesError.value) return 'error'
  if (diariesStatus.value === 'pending') return 'loading'
  return 'ready'
})

function retryDiaries() {
  mineAsync.error.value = null
  mineAsync.refresh()
}

// v10 D-048：未登录点书页 → 弹登录框；登录成功后自动打开创建弹窗（watch loggedIn + pendingCreate）
const pendingCreate = ref(false)

function openLogin() {
  openAuthDialog('login')
}

watch(loggedIn, async (isIn) => {
  if (!isIn) return
  await mineAsync.refresh()
  if (pendingCreate.value) {
    pendingCreate.value = false
    editing.value = null
    prefillDate.value = ''
    editorOpen.value = true
  }
})

// ── 作者操作 ─────────────────────────────────────────────────────
const notice = ref('')
const actionError = ref('')
const busyId = ref<number | null>(null)
const editorOpen = ref(false)
const editing = ref<DiarySummary | null>(null)
const prefillDate = ref('')

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string } }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

function openCreate(date?: string) {
  if (!loggedIn.value) {
    pendingCreate.value = true
    openLogin()
    return
  }
  editing.value = null
  prefillDate.value = typeof date === 'string' ? date : ''
  editorOpen.value = true
}

function isDiary(item: DiarySummary | WorkItem): item is DiarySummary {
  return 'slug' in item
}

function openEdit(item: DiarySummary | WorkItem) {
  if (!isDiary(item)) return
  const diary = item
  editing.value = diary
  prefillDate.value = ''
  editorOpen.value = true
}

async function onSaved() {
  editorOpen.value = false
  editing.value = null
  notice.value = '已保存'
  actionError.value = ''
  await mineAsync.refresh()
}

async function togglePublic(item: DiarySummary | WorkItem) {
  if (!isDiary(item)) return
  const diary = item
  if (busyId.value !== null) return
  busyId.value = diary.id
  actionError.value = ''
  notice.value = ''
  try {
    await $fetch('/api/diaries/' + encodeURIComponent(diary.slug), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: { is_public: diary.is_public === 1 ? 0 : 1 },
    })
    notice.value = diary.is_public === 1 ? '已设为私有' : '已公开到公共空间'
    await mineAsync.refresh()
  } catch (error) {
    actionError.value = apiMessage(error, '操作失败，请稍后重试')
  } finally {
    busyId.value = null
  }
}

async function removeDiary(item: DiarySummary | WorkItem) {
  if (!isDiary(item)) return
  const diary = item
  if (busyId.value !== null) return
  if (!window.confirm('确定删除《' + diary.title + '》吗？删除后不可恢复。')) return
  busyId.value = diary.id
  actionError.value = ''
  notice.value = ''
  try {
    await $fetch('/api/diaries/' + encodeURIComponent(diary.slug), { method: 'DELETE' })
    notice.value = '已删除'
    await mineAsync.refresh()
  } catch (error) {
    actionError.value = apiMessage(error, '删除失败，请稍后重试')
  } finally {
    busyId.value = null
  }
}

useHead({ title: computed(() => `生活记录 · ${config.value['site.title']}`) })
</script>

<template>
  <BaseContainer>
    <h1 class="sr-only">生活记录</h1>
    <p v-if="notice" role="status" class="mb-4 rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ notice }}</p>
    <p v-if="actionError" role="alert" class="mb-4 rounded-md border border-danger px-4 py-2 text-small text-danger">{{ actionError }}</p>

    <BookViewer
      v-if="diariesState === 'login'"
      kind="diary"
      :items="[]"
      :weather="config['weather']"
      :heading-level="3"
      label="生活记录"
      jump
      @create="openCreate"
    />

    <ErrorState v-else-if="diariesState === 'error'" preset="E-1" @retry="retryDiaries" />

    <SkeletonDiaryList v-else-if="diariesState === 'loading'" />

    <template v-else>
      <BookViewer
        kind="diary"
        :items="diaries"
        :weather="config['weather']"
        :heading-level="3"
        :busy="busyId !== null"
        label="生活记录"
        jump
        @edit="openEdit"
        @toggle="togglePublic"
        @remove="removeDiary"
        @create="openCreate"
      />
    </template>

    <ContentEditorDialog
      v-if="editorOpen"
      type="diary"
      :mode="editing ? 'edit' : 'create'"
      :item="editing"
      :prefill-date="prefillDate"
      :weather="config['weather']"
      @saved="onSaved"
      @close="editorOpen = false"
    />
  </BaseContainer>
</template>