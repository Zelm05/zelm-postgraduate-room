<script setup lang="ts">
// 生活记录详情页（IA.md §4.4）：面包屑 + 标题/元信息 + 正文全文（DiaryDetail）+ 书本翻页局部彩蛋（BookViewer）
// 取数：GET /api/diaries/:slug（published = 1 AND slug = ?）；未命中（不存在或草稿）→ 404 状态 + 页内 D-1 未命中态
import type { DiaryDetail as DiaryDetailData, DiarySummary } from '~/types/content'

definePageMeta({
  // slug 变化时重新挂载页面，避免复用上一个 slug 的组件状态
  key: (route) => route.fullPath,
})

// 取数结果用对象包裹：「未命中」也进 SSR payload（若返回 null，Nuxt 视为无缓存，客户端会重新请求并闪一帧骨架，导致 hydration mismatch）
type DiaryResult = { found: true, diary: DiaryDetailData } | { found: false, diary: null }

const route = useRoute()
const slug = computed(() => String(route.params.slug ?? ''))
const requestFetch = useRequestFetch()
const config = useSiteConfig()
const user = useAuthUser()

// 404（不存在 / 草稿）视为「未命中」；其余失败照常抛出走 E-1
function isNotFound(e: unknown): boolean {
  if (!e || typeof e !== 'object') return false
  const err = e as {
    statusCode?: number
    status?: number
    response?: { status?: number }
    data?: { statusCode?: number }
  }
  return err.statusCode === 404 || err.status === 404 || err.response?.status === 404 || err.data?.statusCode === 404
}

const diaryAsync = useAsyncData<DiaryResult>(
  'life-diary-' + slug.value,
  async () => {
    try {
      const diary = await requestFetch<DiaryDetailData>('/api/diaries/' + encodeURIComponent(slug.value))
      return { found: true, diary } as DiaryResult
    } catch (e) {
      if (isNotFound(e)) return { found: false, diary: null } as DiaryResult
      throw e
    }
  },
  { default: () => ({ found: false, diary: null }) as DiaryResult },
)

// 邻近日记摘要（书本翻页彩蛋的页片来源）：与列表页同一 key 'life-diaries'（客户端导航命中缓存不重复请求）
const diariesAsync = useAsyncData<DiarySummary[]>(
  'life-diaries-public',
  () => requestFetch<DiarySummary[]>('/api/diaries'),
  { default: () => [] },
)

if (import.meta.server) await Promise.all([diaryAsync, diariesAsync])

const { data: result, status: diaryStatus, error: diaryError, refresh: refreshDiary } = diaryAsync
const { data: diaries, refresh: refreshDiaries } = diariesAsync

const diary = computed<DiaryDetailData | null>(() => result.value?.diary ?? null)
const isOwner = computed(() => !!diary.value && !!user.value && diary.value.user_id === user.value.id)

const diaryState = computed<'error' | 'missing' | 'loading' | 'ready'>(() => {
  if (diaryError.value) return 'error'
  if (diaryStatus.value === 'pending') return 'loading'
  if (!result.value?.found) return 'missing'
  return 'ready'
})

// SSR 未命中时把 HTTP 状态置为 404（页内仍渲染 D-1 未命中态，保留导航；草稿与不存在同处理）
const event = useRequestEvent()
if (import.meta.server && diaryState.value === 'missing' && event) {
  setResponseStatus(event, 404)
}

function retryDiary() {
  diaryError.value = null
  refreshDiary()
}

// 书本页片：已发布日记摘要（含本篇）；列表不可用时至少用本篇全文作为单页，不阻塞正文
const bookItems = computed<DiarySummary[]>(() => {
  const list = diaries.value ?? []
  const current = diary.value
  if (!current) return list
  return list.some((d) => d.slug === current.slug) ? list : [current, ...list]
})

// ── 作者操作（D-037 / v4 D-041）：书本左右页顶部轻量按钮（仅作者可见） ─────────────
const editorOpen = ref(false)
const editingSlug = ref('')
const busy = ref(false)
const notice = ref('')
const actionError = ref('')

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string } }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

function openEditor(item: DiarySummary) {
  editingSlug.value = item.slug
  editorOpen.value = true
}

async function onSaved() {
  editorOpen.value = false
  notice.value = '已保存'
  actionError.value = ''
  await refreshDiary()
  await refreshDiaries()
}

async function togglePublic(item: DiarySummary) {
  if (busy.value) return
  busy.value = true
  actionError.value = ''
  notice.value = ''
  try {
    await $fetch('/api/diaries/' + encodeURIComponent(item.slug), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: { is_public: item.is_public === 1 ? 0 : 1 },
    })
    notice.value = item.is_public === 1 ? '已设为私有' : '已公开到公共空间'
    await refreshDiary()
    await refreshDiaries()
  } catch (error) {
    actionError.value = apiMessage(error, '操作失败，请稍后重试')
  } finally {
    busy.value = false
  }
}

async function removeDiary(item: DiarySummary) {
  if (busy.value) return
  if (!window.confirm('确定删除《' + item.title + '》吗？删除后不可恢复。')) return
  busy.value = true
  actionError.value = ''
  try {
    await $fetch('/api/diaries/' + encodeURIComponent(item.slug), { method: 'DELETE' })
    if (diary.value && item.slug === diary.value.slug) {
      await navigateTo('/study-room/life')
    } else {
      await refreshDiaries()
    }
  } catch (error) {
    actionError.value = apiMessage(error, '删除失败，请稍后重试')
  } finally {
    busy.value = false
  }
}

useHead({
  title: computed(() => {
    const site = config.value['site.title']
    return diary.value ? `${diary.value.title} · ${site}` : `生活记录 · ${site}`
  }),
})
</script>

<template>
  <BaseContainer>
    <ErrorState v-if="diaryState === 'error'" preset="E-1" heading="生活记录" @retry="retryDiary" />

    <template v-else-if="diaryState === 'loading'">
      <h1 class="sr-only">生活记录</h1>
      <SkeletonDiaryDetail />
    </template>

    <template v-else-if="diaryState === 'missing'">
      <h1 class="sr-only">生活记录</h1>
      <EmptyState preset="D-1" />
    </template>

    <template v-else>
      <DiaryDetail v-if="diary" :diary="diary" :weather="config['weather']" />

      <p v-if="notice" role="status" class="mt-4 text-small text-ink-soft">{{ notice }}</p>
      <p v-if="actionError" role="alert" class="mt-4 text-small text-danger">{{ actionError }}</p>

      <BaseSection title="书本翻页" heading-id="life-diary-book-heading" class="mt-10 lg:mt-12">
        <BookViewer
          kind="diary"
          :items="bookItems"
          :weather="config['weather']"
          :heading-level="3"
          label="日记"
          :busy="busy"
          @edit="openEditor($event as DiarySummary)"
          @toggle="togglePublic($event as DiarySummary)"
          @remove="removeDiary($event as DiarySummary)"
        />
      </BaseSection>
    </template>

    <ContentEditorDialog
      v-if="editorOpen && diary"
      type="diary"
      mode="edit"
      :item="(bookItems.find((d) => d.slug === editingSlug) ?? diary) as DiarySummary"
      :weather="config['weather']"
      @saved="onSaved"
      @close="editorOpen = false"
    />
  </BaseContainer>
</template>