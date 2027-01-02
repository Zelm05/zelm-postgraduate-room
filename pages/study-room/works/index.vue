<script setup lang="ts">
// 项目作品页（IA.md v3.2 §4.6 / D-041）：固定只显示「我的」项目作品（公开内容统一聚合到 /community?tab=public）
// v3 V2（D-037）：登录用户看到自己的全部项目作品（含草稿/私有，显示徽标与 编辑/切换公开/删除）；未登录显示登录引导
import type { WorkItem } from '~/types/content'
import { openAuthDialog } from '~/composables/useAuthDialog'

const config = useSiteConfig()
const requestFetch = useRequestFetch()
const user = useAuthUser()

const loggedIn = computed(() => !!user.value)
function openLogin() {
  openAuthDialog('login', '/study-room/works')
}

const mineAsync = useAsyncData<WorkItem[]>(
  'works-mine',
  () => requestFetch<WorkItem[]>('/api/works', { query: { scope: 'mine' } }),
  { default: () => [], immediate: loggedIn.value },
)

if (import.meta.server) await mineAsync

const works = computed<WorkItem[]>(() => mineAsync.data.value ?? [])

// F1 轻量搜索：客户端对 title/tags/description/content/url 做不区分大小写子串匹配
const keyword = ref('')
const filteredWorks = computed<WorkItem[]>(() => {
  const list = works.value
  const needle = keyword.value.trim().toLowerCase()
  if (!needle) return list
  return list.filter((item) => {
    const fields = [item.title, item.description, Array.isArray(item.tags) ? item.tags.join(' ') : '']
    return fields.some((field) => (field ?? '').toLowerCase().includes(needle))
  })
})

const listState = computed<'login' | 'error' | 'empty' | 'empty-search' | 'loading' | 'ready'>(() => {
  if (!loggedIn.value) return 'login'
  if (mineAsync.error.value) return 'error'
  if (mineAsync.status.value === 'pending') return 'loading'
  if (!works.value.length) return 'empty'
  if (!filteredWorks.value.length) return 'empty-search'
  return 'ready'
})

function retryWorks() {
  mineAsync.error.value = null
  mineAsync.refresh()
}

const heading = '全部项目作品'

// ── 作者操作 ─────────────────────────────────────────────────────
const notice = ref('')
const actionError = ref('')
const busyId = ref<number | null>(null)
const editorOpen = ref(false)
const editing = ref<WorkItem | null>(null)

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string } }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

function openCreate() {
  editing.value = null
  editorOpen.value = true
}

function openEdit(work: WorkItem) {
  editing.value = work
  editorOpen.value = true
}

async function onSaved() {
  editorOpen.value = false
  editing.value = null
  notice.value = '已保存'
  actionError.value = ''
  await mineAsync.refresh()
}

async function togglePublic(work: WorkItem) {
  if (busyId.value !== null) return
  busyId.value = work.id
  actionError.value = ''
  notice.value = ''
  try {
    await $fetch('/api/works/' + work.id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: { is_public: work.is_public === 1 ? 0 : 1 },
    })
    notice.value = work.is_public === 1 ? '已设为私有' : '已公开到公共空间'
    await mineAsync.refresh()
  } catch (error) {
    actionError.value = apiMessage(error, '操作失败，请稍后重试')
  } finally {
    busyId.value = null
  }
}

async function removeWork(work: WorkItem) {
  if (busyId.value !== null) return
  if (!window.confirm('确定删除《' + work.title + '》吗？删除后不可恢复。')) return
  busyId.value = work.id
  actionError.value = ''
  notice.value = ''
  try {
    await $fetch('/api/works/' + work.id, { method: 'DELETE' })
    notice.value = '已删除'
    await mineAsync.refresh()
  } catch (error) {
    actionError.value = apiMessage(error, '删除失败，请稍后重试')
  } finally {
    busyId.value = null
  }
}

useHead({ title: computed(() => `项目作品 · ${config.value['site.title']}`) })
</script>

<template>
  <BaseContainer>
    <h1 class="sr-only">项目作品</h1>
    <BaseSection :title="heading" heading-id="works-grid-heading">
      <template #actions>
        <BaseButton v-if="loggedIn" variant="primary" @click="openCreate">
          <BaseIcon name="plus" size="sm" />
          添加项目作品
        </BaseButton>
      </template>

      <p v-if="notice" role="status" class="mb-4 rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ notice }}</p>
      <p v-if="actionError" role="alert" class="mb-4 rounded-md border border-danger px-4 py-2 text-small text-danger">{{ actionError }}</p>

      <div v-if="listState === 'login'" class="flex flex-col items-start gap-4 rounded-lg border border-border bg-surface p-6">
        <p class="text-body text-ink-soft">登录后可以添加项目作品，并管理自己的内容。</p>
        <BaseButton variant="primary" @click="openLogin">去登录</BaseButton>
      </div>

      <ErrorState v-else-if="listState === 'error'" preset="E-1" @retry="retryWorks" />
      <SkeletonWorkGrid v-else-if="listState === 'loading'" />
      <EmptyState
        v-else-if="listState === 'empty'"
        preset="L-6"
        title="还没有项目作品"
        description=""
      />
      <template v-else>
        <div class="mb-4 flex flex-wrap items-center gap-2">
          <label for="work-search" class="sr-only">搜索项目作品</label>
          <input
            id="work-search"
            v-model="keyword"
            type="search"
            name="q"
            autocomplete="off"
            maxlength="60"
            placeholder="搜索项目作品标题、简介或标签"
            class="min-h-touch min-w-0 flex-1 rounded-md border border-border-strong bg-input-bg px-3 py-2 text-small text-ink focus-visible:outline-none focus-visible:shadow-focus sm:max-w-md"
          >
          <BaseButton v-if="keyword" variant="ghost" size="sm" @click="keyword = ''">清空</BaseButton>
        </div>
        <EmptyState
          v-if="listState === 'empty-search'"
          preset="L-6"
          title="没有匹配的项目作品"
          description="换个关键词试试，或清空搜索。"
        />
        <WorkGrid
          v-else
          :works="filteredWorks"
          :heading-level="3"
          owner
          :busy="busyId !== null"
          @edit="openEdit"
          @toggle="togglePublic"
          @remove="removeWork"
        />
      </template>
    </BaseSection>

    <ContentEditorDialog
      v-if="editorOpen"
      type="work"
      :mode="editing ? 'edit' : 'create'"
      :item="editing"
      @saved="onSaved"
      @close="editorOpen = false"
    />
  </BaseContainer>
</template>