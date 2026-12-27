<script setup lang="ts">
// 作品详情页（D-019）：面包屑 + 标题/元信息 + 正文全文（WorkDetail）+ 书本翻页局部彩蛋（BookViewer kind="work"）
// 取数：GET /api/works/:slug（slug 即 works.id 的十进制字符串；WHERE published = 1 AND id = ?）
// 未命中（不存在 / 非正整数 / 草稿）→ HTTP 404 + 页内未命中态（沿用阶段 11 的 D-1 模式，作品文案与返回作品列表）
import type { WorkItem } from '~/types/content'

definePageMeta({
  // slug 变化时重新挂载页面，避免复用上一个 slug 的组件状态
  key: (route) => route.fullPath,
})

// 取数结果用对象包裹（阶段 11 教训）：未命中结果也进 SSR payload，避免客户端重取闪骨架
type WorkResult = { found: true; work: WorkItem } | { found: false; work: null }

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

const workAsync = useAsyncData<WorkResult>(
  'works-work-' + slug.value,
  async () => {
    try {
      const work = await requestFetch<WorkItem>('/api/works/' + encodeURIComponent(slug.value))
      return { found: true, work } as WorkResult
    } catch (e) {
      if (isNotFound(e)) return { found: false, work: null } as WorkResult
      throw e
    }
  },
  { default: () => ({ found: false, work: null }) as WorkResult },
)

// 已发布作品列表（书本翻页彩蛋的页片来源）：与列表页同一 key 'works-all'（客户端导航命中缓存不重复请求）
const worksAsync = useAsyncData<WorkItem[]>(
  'works-public',
  () => requestFetch<WorkItem[]>('/api/works'),
  { default: () => [] },
)

if (import.meta.server) await Promise.all([workAsync, worksAsync])

const { data: result, status: workStatus, error: workError, refresh: refreshWork } = workAsync
const { data: works, refresh: refreshWorks } = worksAsync

const work = computed<WorkItem | null>(() => result.value?.work ?? null)
const isOwner = computed(() => !!work.value && !!user.value && work.value.user_id === user.value.id)

const workState = computed<'error' | 'missing' | 'loading' | 'ready'>(() => {
  if (workError.value) return 'error'
  if (workStatus.value === 'pending') return 'loading'
  if (!result.value?.found) return 'missing'
  return 'ready'
})

// SSR 未命中时把 HTTP 状态置为 404（页内仍渲染未命中态，保留导航；草稿与不存在同处理）
const event = useRequestEvent()
if (import.meta.server && workState.value === 'missing' && event) {
  setResponseStatus(event, 404)
}

function retryWork() {
  workError.value = null
  refreshWork()
}

// 书本页片：已发布作品（含本篇）；列表不可用时至少用本篇作为单页，不阻塞正文
const bookItems = computed<WorkItem[]>(() => {
  const list = works.value ?? []
  const current = work.value
  if (!current) return list
  return list.some((w) => w.id === current.id) ? list : [current, ...list]
})

// ── 作者操作（D-037 / v4 D-041）：书本左右页顶部轻量按钮（仅作者可见） ─────────────
const editorOpen = ref(false)
const editingId = ref<number | null>(null)
const busy = ref(false)
const notice = ref('')
const actionError = ref('')

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string } }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

function openEditor(item: WorkItem) {
  editingId.value = item.id
  editorOpen.value = true
}

async function onSaved() {
  editorOpen.value = false
  notice.value = '已保存'
  actionError.value = ''
  await refreshWork()
  await refreshWorks()
}

async function togglePublic(item: WorkItem) {
  if (busy.value) return
  busy.value = true
  actionError.value = ''
  notice.value = ''
  try {
    await $fetch('/api/works/' + item.id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: { is_public: item.is_public === 1 ? 0 : 1 },
    })
    notice.value = item.is_public === 1 ? '已设为私有' : '已公开到公共空间'
    await refreshWork()
    await refreshWorks()
  } catch (error) {
    actionError.value = apiMessage(error, '操作失败，请稍后重试')
  } finally {
    busy.value = false
  }
}

async function removeWork(item: WorkItem) {
  if (busy.value) return
  if (!window.confirm('确定删除《' + item.title + '》吗？删除后不可恢复。')) return
  busy.value = true
  actionError.value = ''
  try {
    await $fetch('/api/works/' + item.id, { method: 'DELETE' })
    if (work.value && item.id === work.value.id) {
      await navigateTo('/study-room/works')
    } else {
      await refreshWorks()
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
    return work.value ? `${work.value.title} · ${site}` : `项目作品 · ${site}`
  }),
})
</script>

<template>
  <BaseContainer>
    <ErrorState v-if="workState === 'error'" preset="E-1" heading="项目作品" @retry="retryWork" />

    <template v-else-if="workState === 'loading'">
      <h1 class="sr-only">项目作品</h1>
      <SkeletonWorkDetail />
    </template>

    <template v-else-if="workState === 'missing'">
      <h1 class="sr-only">项目作品</h1>
      <EmptyState preset="D-2" />
    </template>

    <template v-else>
      <WorkDetail v-if="work" :work="work" :heading-level="1" />

      <p v-if="notice" role="status" class="mt-4 text-small text-ink-soft">{{ notice }}</p>
      <p v-if="actionError" role="alert" class="mt-4 text-small text-danger">{{ actionError }}</p>

      <BaseSection title="书本翻页" heading-id="works-book-heading" class="mt-10 lg:mt-12">
        <BookViewer
          kind="work"
          :items="bookItems"
          :heading-level="3"
          label="项目作品"
          :busy="busy"
          @edit="openEditor($event as WorkItem)"
          @toggle="togglePublic($event as WorkItem)"
          @remove="removeWork($event as WorkItem)"
        />
      </BaseSection>
    </template>

    <ContentEditorDialog
      v-if="editorOpen && work"
      type="work"
      mode="edit"
      :item="(bookItems.find((x) => x.id === editingId) ?? work) as WorkItem"
      @saved="onSaved"
      @close="editorOpen = false"
    />
  </BaseContainer>
</template>