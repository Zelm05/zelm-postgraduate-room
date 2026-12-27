// 工具页存储 composable（v5 D-043）：六个工具页共用
// 统一键：dsh_tools:{userId|guest}:{tool}；SSR 首帧渲染默认值，onMounted 后再读本地存储；只读/写 localStorage，不调 Notification API。
import { useAuthUser } from '~/composables/useAuth'

export interface PomodoroTask { id: string; name: string; minutes: number; remaining: number; running: boolean; done: boolean }
export interface Stopwatch { id: string; name: string; elapsed: number; running: boolean }
export interface TodoItem { id: string; text: string; done: boolean }
export interface WeekPlanDay { day: string; items: string[] }
export interface CountdownConfig { target: string }

export const WEEK_DAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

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
