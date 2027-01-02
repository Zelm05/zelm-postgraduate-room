// 工具页存储 composable（v5 D-043）：六个工具页共用
// 统一键：dsh_tools:{userId|guest}:{tool}；SSR 首帧渲染默认值，onMounted 后再读本地存储；只读/写 localStorage，不调 Notification API。
// F3（D-054）：导出/导入（TOOL_KEYS 白名单 + version=1 校验）；待办/周计划旧数据归一化。
import { useAuthUser } from '~/composables/useAuth'

export interface PomodoroTask { id: string; name: string; minutes: number; remaining: number; running: boolean; done: boolean }
export interface Stopwatch { id: string; name: string; elapsed: number; running: boolean }
export interface TodoItem {
  id: string
  text: string
  done: boolean
  /** F3：可选截止日期（YYYY-MM-DD） */
  due?: string
  /** F3：优先级，默认 normal */
  priority?: 'normal' | 'high'
  /** F3：排序位置（数组顺序持久化） */
  order?: number
}
export interface WeekPlanEntry { id: string; text: string; done: boolean }
export interface WeekPlanDay { day: string; items: Array<string | WeekPlanEntry> }
export interface CountdownConfig { target: string }

export const WEEK_DAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
export const TOOL_KEYS = ['todo', 'week', 'pomodoro', 'stopwatch', 'breathing', 'countdown'] as const
export type ToolKey = (typeof TOOL_KEYS)[number]

export function useToolPrefix() {
  const user = useAuthUser()
  return computed(() => 'dsh_tools:' + (user.value?.id ?? 'guest') + ':')
}

export function useToolStore<T>(key: string, fallback: () => T) {
  const prefix = useToolPrefix()
  const state = ref<T>(fallback()) as Ref<T>
  const hydrated = ref(false)

  function read(): T {
    if (typeof window === 'undefined') return fallback()
    try {
      const raw = window.localStorage.getItem(prefix.value + key)
      if (!raw) return fallback()
      return JSON.parse(raw) as T
    } catch {
      return fallback()
    }
  }

  function persist() {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(prefix.value + key, JSON.stringify(state.value))
    } catch {
      /* 存储不可用时只保留内存态 */
    }
  }

  onMounted(() => {
    state.value = read()
    hydrated.value = true
  })

  watch(state, () => {
    if (hydrated.value) persist()
  }, { deep: true })

  return { state, hydrated }
}

export function toolUid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

export function fmtClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const m = Math.floor(s / 60)
  const r = s % 60
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0')
}

// ── F3：待办 / 周计划旧数据归一化 ────────────────────────────────

/** 把任意旧格式待办数组归一化为 TodoItem[]（旧 {id,text,done} 补 due/priority/order） */
export function normalizeTodoList(raw: unknown): TodoItem[] {
  if (!Array.isArray(raw)) return []
  const out: TodoItem[] = []
  raw.forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') return
    const item = entry as Record<string, unknown>
    const text = typeof item.text === 'string' ? item.text : ''
    if (!text) return
    const id = typeof item.id === 'string' && item.id ? item.id : toolUid()
    const todo: TodoItem = {
      id,
      text,
      done: item.done === true,
      priority: item.priority === 'high' ? 'high' : 'normal',
      order: typeof item.order === 'number' && Number.isFinite(item.order) ? item.order : index,
    }
    if (typeof item.due === 'string' && item.due) todo.due = item.due
    out.push(todo)
  })
  return out.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}

/** 把任意旧格式周计划归一化为 WeekPlanDay[]（旧 string[] 转成 {id,text,done:false}） */
export function normalizeWeekPlan(raw: unknown): WeekPlanDay[] {
  const source = Array.isArray(raw) ? raw : []
  return WEEK_DAYS.map((day) => {
    const found = source.find((d) => d && typeof d === 'object' && (d as Record<string, unknown>).day === day) as Record<string, unknown> | undefined
    const rawItems = found && Array.isArray(found.items) ? found.items : []
    const items: WeekPlanEntry[] = []
    for (const entry of rawItems) {
      if (typeof entry === 'string') {
        if (entry) items.push({ id: toolUid(), text: entry, done: false })
      } else if (entry && typeof entry === 'object') {
        const obj = entry as Record<string, unknown>
        const text = typeof obj.text === 'string' ? obj.text : ''
        if (!text) continue
        items.push({ id: typeof obj.id === 'string' && obj.id ? obj.id : toolUid(), text, done: obj.done === true })
      }
    }
    return { day, items }
  })
}

// ── F3：导出 / 导入（仅本机 localStorage，不联网）────────────────

export interface ToolExportPayload {
  version: 1
  exportedAt: string
  key: string
  tools: Record<string, unknown>
}

export type ToolImportResult = { ok: true; keys: string[] } | { ok: false; error: string }

export function exportTools(prefix: string): ToolExportPayload {
  const tools: Record<string, unknown> = {}
  if (typeof window !== 'undefined') {
    for (const key of TOOL_KEYS) {
      const raw = window.localStorage.getItem(prefix + key)
      if (raw == null) continue
      try { tools[key] = JSON.parse(raw) } catch { tools[key] = raw }
    }
  }
  return { version: 1, exportedAt: new Date().toISOString(), key: prefix, tools }
}

/** 校验导入载荷并写入 localStorage；非法 JSON/结构返回明确错误且不覆盖现有数据 */
export function importTools(prefix: string, payload: string | unknown): ToolImportResult {
  let data: unknown = payload
  if (typeof payload === 'string') {
    try { data = JSON.parse(payload) } catch { return { ok: false, error: '文件不是合法的 JSON' } }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: '导入文件结构不正确' }
  const obj = data as Record<string, unknown>
  if (obj.version !== 1) return { ok: false, error: '仅支持 version=1 的工具导出文件' }
  if (!obj.tools || typeof obj.tools !== 'object' || Array.isArray(obj.tools)) return { ok: false, error: '导入文件缺少 tools 对象' }
  const tools = obj.tools as Record<string, unknown>
  const keys = Object.keys(tools)
  const invalid = keys.filter((k) => !(TOOL_KEYS as readonly string[]).includes(k))
  if (invalid.length) return { ok: false, error: '包含未知工具键：' + invalid.join(', ') }
  if (typeof window === 'undefined') return { ok: false, error: '仅在浏览器中可用' }
  try {
    for (const key of keys) {
      window.localStorage.setItem(prefix + key, JSON.stringify(tools[key]))
    }
  } catch {
    return { ok: false, error: '写入本地存储失败' }
  }
  return { ok: true, keys }
}
