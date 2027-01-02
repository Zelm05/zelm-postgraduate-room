<script setup lang="ts">
// 工具页（v5 D-043）：6 个工具卡窗格 —— 点击进入各自独立页面；数据只存本机 localStorage
// v6 D-044：站长推荐快捷网页（GET /api/tool-shortcuts 公开读；owner 可增删改）。
import { BRAND_NAME } from '~/constants/site-config'
import { exportTools, importTools, useToolPrefix } from '~/composables/useToolStore'

interface ToolCard {
  key: string
  title: string
  description: string
  icon: 'timer' | 'clock' | 'check' | 'calendar' | 'breath' | 'countdown'
  path: string
}

interface ShortcutItem {
  id: number
  title: string
  url: string
  sort_order: number
}

const toolCards: ToolCard[] = [
  { key: 'pomodoro', title: '番茄钟', description: '多条专注任务，各自计时与休息提醒。', icon: 'timer', path: '/tools/pomodoro' },
  { key: 'stopwatch', title: '正计时', description: '多个秒表并行，记录每项学习用时。', icon: 'clock', path: '/tools/stopwatch' },
  { key: 'todo', title: '待办', description: '把今天要做的事列出来，逐项勾掉。', icon: 'check', path: '/tools/todo' },
  { key: 'week-plan', title: '周计划', description: '按周一至周日安排一周的学习节奏。', icon: 'calendar', path: '/tools/week-plan' },
  { key: 'breathing', title: '4-7-8 呼吸', description: '吸气 4 秒、屏息 7 秒、呼气 8 秒，放松一下。', icon: 'breath', path: '/tools/breathing' },
  { key: 'countdown', title: '考研倒计时卡', description: '距目标日期还有多少天，一眼可见。', icon: 'countdown', path: '/tools/countdown' },
]

const user = useAuthUser()
const requestFetch = useRequestFetch()
const isOwner = computed(() => user.value?.role === 'owner')

const shortcutsAsync = useAsyncData(
  () => 'tool-shortcuts-' + (user.value?.id ?? 0),
  async () => {
    const res = await requestFetch<{ data: { items: ShortcutItem[] } }>('/api/tool-shortcuts')
    return res.data.items
  },
  { default: () => [] as ShortcutItem[] },
)
if (import.meta.server) await shortcutsAsync
const shortcuts = computed(() => shortcutsAsync.data.value ?? [])

const shortcutError = ref('')
// 出错字段（m14200 D3）：与 #shortcut-error 的 aria-describedby / aria-invalid 联动
const shortcutErrorField = ref<'title' | 'url' | ''>('')
const editingId = ref<number | null>(null)
const form = reactive({ title: '', url: '', sort_order: 0 })
const savingShortcut = ref(false)

function resetForm() {
  editingId.value = null
  form.title = ''
  form.url = ''
  form.sort_order = 0
}

function startEdit(item: ShortcutItem) {
  editingId.value = item.id
  form.title = item.title
  form.url = item.url
  form.sort_order = item.sort_order
  shortcutError.value = ''
  shortcutErrorField.value = ''
}

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string }; message?: string }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

async function saveShortcut() {
  if (savingShortcut.value) return
  const title = form.title.trim()
  const url = form.url.trim()
  if (!title) { shortcutError.value = '标题不能为空'; shortcutErrorField.value = 'title'; return }
  if (!/^https?:\/\/\S+$/i.test(url)) { shortcutError.value = '链接需以 http:// 或 https:// 开头'; shortcutErrorField.value = 'url'; return }
  savingShortcut.value = true
  shortcutError.value = ''
  shortcutErrorField.value = ''
  try {
    const body = { title, url, sort_order: Number(form.sort_order) || 0 }
    if (editingId.value) {
      await $fetch('/api/tool-shortcuts/' + editingId.value, { method: 'PUT', body })
    } else {
      await $fetch('/api/tool-shortcuts', { method: 'POST', body })
    }
    await shortcutsAsync.refresh()
    resetForm()
  } catch (e) {
    shortcutError.value = apiMessage(e, '保存失败，请稍后重试')
  } finally {
    savingShortcut.value = false
  }
}

async function deleteShortcut(item: ShortcutItem) {
  if (savingShortcut.value) return
  if (!window.confirm('确定删除「' + item.title + '」吗？')) return
  savingShortcut.value = true
  shortcutError.value = ''
  try {
    await $fetch('/api/tool-shortcuts/' + item.id, { method: 'DELETE' })
    if (editingId.value === item.id) resetForm()
    await shortcutsAsync.refresh()
  } catch (e) {
    shortcutError.value = apiMessage(e, '删除失败，请稍后重试')
  } finally {
    savingShortcut.value = false
  }
}

// F3（D-054）：工具数据导出/导入（仅本机 localStorage；按当前登录态 prefix 各自作用）
const toolPrefix = useToolPrefix()
const importInput = ref<HTMLInputElement | null>(null)
const transferNotice = ref('')
const transferError = ref('')

function exportData() {
  transferError.value = ''
  transferNotice.value = ''
  const payload = exportTools(toolPrefix.value)
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'tools-export-' + new Date().toISOString().slice(0, 10) + '.json'
  a.click()
  URL.revokeObjectURL(url)
  transferNotice.value = '已导出工具数据（' + Object.keys(payload.tools).length + ' 个工具有数据）'
}

function pickImportFile() {
  transferError.value = ''
  transferNotice.value = ''
  importInput.value?.click()
}

async function onImportFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const text = await file.text()
  input.value = ''
  if (typeof window !== 'undefined' && !window.confirm('导入将覆盖当前账号本机的工具数据，确定继续吗？')) return
  const result = importTools(toolPrefix.value, text)
  if (!result.ok) { transferError.value = result.error; return }
  transferNotice.value = '已导入 ' + result.keys.length + ' 个工具的数据，刷新页面后生效。'
}

// F4（D-055）：工具云同步——登录后手动上传/下载 user_tools，未改变各工具页 localStorage 主存储
const cloudBusy = ref(false)

async function cloudUpload() {
  if (cloudBusy.value || !user.value) return
  cloudBusy.value = true
  transferError.value = ''
  transferNotice.value = ''
  try {
    const payload = exportTools(toolPrefix.value)
    const tools: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(payload.tools)) {
      if (Array.isArray(value) && !value.length) continue
      tools[key] = value
    }
    if (!Object.keys(tools).length) { transferNotice.value = '本机暂无工具数据可上传'; return }
    await $fetch('/api/me/tools', { method: 'PUT', body: { tools } })
    transferNotice.value = '已上传 ' + Object.keys(tools).length + ' 个工具到云端'
  } catch (e) {
    transferError.value = apiMessage(e, '上传失败，请稍后重试')
  } finally {
    cloudBusy.value = false
  }
}

async function cloudDownload() {
  if (cloudBusy.value || !user.value) return
  if (!window.confirm('下载云端工具数据将覆盖当前本机对应工具数据，确定继续吗？')) return
  cloudBusy.value = true
  transferError.value = ''
  transferNotice.value = ''
  try {
    const res = await $fetch<{ data: { items: Array<{ tool_key: string; payload: unknown }> } }>('/api/me/tools')
    const tools: Record<string, unknown> = {}
    for (const item of res.data.items) tools[item.tool_key] = item.payload
    if (!Object.keys(tools).length) { transferNotice.value = '云端暂无工具数据'; return }
    const result = importTools(toolPrefix.value, JSON.stringify({ version: 1, tools }))
    if (!result.ok) { transferError.value = result.error; return }
    transferNotice.value = '已下载 ' + result.keys.length + ' 个工具，刷新页面后生效。'
  } catch (e) {
    transferError.value = apiMessage(e, '下载失败，请稍后重试')
  } finally {
    cloudBusy.value = false
  }
}

useHead({ title: computed(() => '工具 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <h1 class="sr-only">工具</h1>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p v-if="!shortcuts.length && !isOwner" class="text-small text-ink-faint">还没有站长推荐网页</p>
      <div class="ml-auto flex flex-wrap items-center gap-2">
        <BaseButton variant="secondary" size="sm" @click="exportData">导出工具数据</BaseButton>
        <BaseButton variant="secondary" size="sm" @click="pickImportFile">导入工具数据</BaseButton>
        <template v-if="user">
          <BaseButton variant="secondary" size="sm" :disabled="cloudBusy" @click="cloudUpload">上传云端</BaseButton>
          <BaseButton variant="secondary" size="sm" :disabled="cloudBusy" @click="cloudDownload">下载云端</BaseButton>
        </template>
        <input ref="importInput" type="file" accept="application/json,.json" class="sr-only" aria-label="选择工具数据文件" @change="onImportFile">
      </div>
    </div>
    <p v-if="transferError" role="alert" class="mb-4 rounded-md border border-danger px-4 py-2 text-small text-danger">{{ transferError }}</p>
    <p v-if="transferNotice" role="status" class="mb-4 rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ transferNotice }}</p>
    <section v-if="shortcuts.length || isOwner" class="rounded-xl border border-border bg-surface p-5" aria-labelledby="tool-shortcuts-heading">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 id="tool-shortcuts-heading" class="font-serif text-h3 text-ink">站长推荐</h2>
        <span class="text-caption text-ink-faint">常用学习站外链，新窗口打开</span>
      </div>

      <ul v-if="shortcuts.length" class="mt-4 flex flex-col gap-2">
        <li v-for="item in shortcuts" :key="item.id" class="flex flex-wrap items-center gap-3 rounded-md border border-border bg-surface-muted px-3 py-2">
          <a
            :href="item.url"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex min-w-0 flex-1 items-center gap-2 text-small font-medium text-accent hover:underline focus-visible:outline-none focus-visible:shadow-focus"
          >
            <BaseIcon name="external" size="sm" />
            <span class="truncate">{{ item.title }}</span>
          </a>
          <span class="hidden max-w-[40%] truncate text-caption text-ink-faint md:inline">{{ item.url }}</span>
          <template v-if="isOwner">
            <BaseButton variant="ghost" size="sm" aria-label="编辑快捷网页" @click="startEdit(item)">
              <BaseIcon name="edit" size="sm" />
              编辑
            </BaseButton>
            <BaseButton variant="ghost" size="sm" aria-label="删除快捷网页" :disabled="savingShortcut" @click="deleteShortcut(item)">
              <BaseIcon name="trash" size="sm" />
              删除
            </BaseButton>
          </template>
        </li>
      </ul>
      <form v-if="isOwner" class="mt-4 flex flex-col gap-3 border-t border-border pt-4" novalidate @submit.prevent="saveShortcut">
        <div class="flex flex-wrap gap-3">
          <div class="flex min-w-0 flex-1 flex-col gap-1">
            <label for="shortcut-title" class="text-small font-medium text-ink">标题</label>
            <input id="shortcut-title" v-model="form.title" type="text" maxlength="30" :aria-invalid="shortcutErrorField === 'title' ? 'true' : undefined" :aria-describedby="shortcutErrorField === 'title' ? 'shortcut-error' : undefined" class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus">
          </div>
          <div class="flex min-w-0 flex-1 flex-col gap-1">
            <label for="shortcut-url" class="text-small font-medium text-ink">链接</label>
            <input id="shortcut-url" v-model="form.url" type="url" maxlength="500" placeholder="https://" :aria-invalid="shortcutErrorField === 'url' ? 'true' : undefined" :aria-describedby="shortcutErrorField === 'url' ? 'shortcut-error' : undefined" class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus">
          </div>
          <div class="flex w-24 flex-col gap-1">
            <label for="shortcut-sort" class="text-small font-medium text-ink">排序</label>
            <input id="shortcut-sort" v-model.number="form.sort_order" type="number" min="0" max="9999" class="tabular min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus">
          </div>
        </div>
        <p v-if="shortcutError" id="shortcut-error" role="alert" class="text-small text-danger">{{ shortcutError }}</p>
        <div class="flex flex-wrap items-center gap-3">
          <BaseButton type="submit" variant="primary" size="sm" :disabled="savingShortcut">
            <BaseIcon name="check" size="sm" />
            {{ editingId ? '保存修改' : '添加快捷网页' }}
          </BaseButton>
          <BaseButton v-if="editingId" type="button" variant="secondary" size="sm" :disabled="savingShortcut" @click="resetForm">取消编辑</BaseButton>
        </div>
      </form>
    </section>

    <ul class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="工具列表">
      <li v-for="item in toolCards" :key="item.key">
        <NuxtLink
          :to="item.path"
          class="flex h-full flex-col gap-3 rounded-xl border border-border bg-surface p-5 transition-colors hover:border-border-strong hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
        >
          <span class="inline-flex h-10 w-10 items-center justify-center rounded-pill bg-accent-soft text-accent">
            <BaseIcon :name="item.icon" size="md" />
          </span>
          <span class="font-serif text-h3 text-ink">{{ item.title }}</span>
          <span class="text-small text-ink-soft">{{ item.description }}</span>
        </NuxtLink>
      </li>
    </ul>
  </BaseContainer>
</template>