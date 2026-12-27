<script setup lang="ts">
// 资料库页（IA.md v3.2 §4.5 / D-041）：固定只显示「我的」资料（公开内容统一聚合到 /community?tab=public）+ 科目筛选条（客户端可见状态）
// v3 V2（D-037）：登录用户看到自己的全部资料（含草稿/私有，显示徽标与 编辑/切换公开/删除）；未登录显示登录引导
import type { ResourceItem, SubjectCode, SubjectOption } from '~/types/content'
import { openAuthDialog } from '~/composables/useAuthDialog'

const config = useSiteConfig()
const requestFetch = useRequestFetch()
const user = useAuthUser()

const loggedIn = computed(() => !!user.value)
function openLogin() {
  openAuthDialog('login', '/study-room/resources')
}

const mineAsync = useAsyncData<ResourceItem[]>(
  'resources-mine',
  () => requestFetch<ResourceItem[]>('/api/resources', { query: { scope: 'mine' } }),
  { default: () => [], immediate: loggedIn.value },
)

if (import.meta.server) await mineAsync

const resources = computed<ResourceItem[]>(() => mineAsync.data.value ?? [])

const subjects = computed<SubjectOption[]>(() => config.value['resources.subjects'])
const subjectCodes = computed(() => subjects.value.map((s) => s.value))
const selected = ref<SubjectCode | null>(null)

const filtered = computed<ResourceItem[]>(() => {
  const list = resources.value ?? []
  if (!selected.value) return list
  return list.filter((item) => item.subject === selected.value)
})

const listState = computed<'login' | 'error' | 'empty-all' | 'empty-filter' | 'loading' | 'ready'>(() => {
  if (!loggedIn.value) return 'login'
  if (mineAsync.error.value) return 'error'
  if (mineAsync.status.value === 'pending') return 'loading'
  if (!resources.value.length) return 'empty-all'
  if (!filtered.value.length) return 'empty-filter'
  return 'ready'
})

const currentSubjectLabel = computed(() => {
  const code = selected.value
  if (!code) return ''
  return subjects.value.find((s) => s.value === code)?.label ?? ''
})

const heading = computed(() => {
  return selected.value ? `资料 · ${currentSubjectLabel.value}` : '全部资料'
})

function onSelect(value: SubjectCode | null) {
  selected.value = value !== null && subjectCodes.value.includes(value) ? value : null
}

function resetFilter() {
  selected.value = null
}

function retryResources() {
  mineAsync.error.value = null
  mineAsync.refresh()
}

// ── 作者操作 ─────────────────────────────────────────────────────
const notice = ref('')
const actionError = ref('')
const busyId = ref<number | null>(null)
const editorOpen = ref(false)
const editing = ref<ResourceItem | null>(null)

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string } }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

function openCreate() {
  editing.value = null
  editorOpen.value = true
}

function openEdit(item: ResourceItem) {
  editing.value = item
  editorOpen.value = true
}

async function onSaved() {
  editorOpen.value = false
  editing.value = null
  notice.value = '已保存'
  actionError.value = ''
  await mineAsync.refresh()
}

async function togglePublic(item: ResourceItem) {
  if (busyId.value !== null) return
  busyId.value = item.id
  actionError.value = ''
  notice.value = ''
  try {
    await $fetch('/api/resources/' + item.id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: { is_public: item.is_public === 1 ? 0 : 1 },
    })
    notice.value = item.is_public === 1 ? '已设为私有' : '已公开到公共空间'
    await mineAsync.refresh()
  } catch (error) {
    actionError.value = apiMessage(error, '操作失败，请稍后重试')
  } finally {
    busyId.value = null
  }
}

async function removeResource(item: ResourceItem) {
  if (busyId.value !== null) return
  if (!window.confirm('确定删除《' + item.title + '》吗？删除后不可恢复。')) return
  busyId.value = item.id
  actionError.value = ''
  notice.value = ''
  try {
    await $fetch('/api/resources/' + item.id, { method: 'DELETE' })
    notice.value = '已删除'
    await mineAsync.refresh()
  } catch (error) {
    actionError.value = apiMessage(error, '删除失败，请稍后重试')
  } finally {
    busyId.value = null
  }
}

useHead({ title: computed(() => `资料库 · ${config.value['site.title']}`) })
</script>

<template>
  <BaseContainer>
    <h1 class="sr-only">资料库</h1>
    <BaseSection :title="heading" heading-id="resources-list-heading">
      <template #actions>
        <BaseButton v-if="loggedIn" variant="primary" @click="openCreate">
          <BaseIcon name="plus" size="sm" />
          添加资料
        </BaseButton>
      </template>

      <p v-if="notice" role="status" class="mb-4 rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ notice }}</p>
      <p v-if="actionError" role="alert" class="mb-4 rounded-md border border-danger px-4 py-2 text-small text-danger">{{ actionError }}</p>

      <div v-if="listState === 'login'" class="flex flex-col items-start gap-4 rounded-lg border border-border bg-surface p-6">
        <p class="text-body text-ink-soft">登录后可以收藏资料，并管理自己的内容。</p>
        <BaseButton variant="primary" @click="openLogin">去登录</BaseButton>
      </div>

      <ErrorState v-else-if="listState === 'error'" preset="E-1" @retry="retryResources" />

      <SkeletonResourceList v-else-if="listState === 'loading'" />

      <template v-else>
        <SubjectFilter :subjects="subjects" :current="selected" @select="onSelect" />

        <EmptyState
          v-if="listState === 'empty-all'"
          preset="L-4"
          title="还没有资料"
          description=""
        />

        <EmptyState
          v-else-if="listState === 'empty-filter'"
          preset="L-5"
          @action="resetFilter"
        />

        <ResourceList
          v-else
          :resources="filtered"
          :subjects="subjects"
          :heading-level="3"
          owner
          :busy="busyId !== null"
          @edit="openEdit"
          @toggle="togglePublic"
          @remove="removeResource"
        />
      </template>
    </BaseSection>

    <ContentEditorDialog
      v-if="editorOpen"
      type="resource"
      :mode="editing ? 'edit' : 'create'"
      :item="editing"
      :subjects="subjects"
      @saved="onSaved"
      @close="editorOpen = false"
    />
  </BaseContainer>
</template>