import type { Ref } from 'vue'

// 全站登录/注册弹窗状态（v5 D-043）：layouts/default.vue 挂载一次 AuthDialog，任意页面通过 openAuthDialog 打开。
export type AuthDialogMode = 'login' | 'register'

export interface AuthDialogState {
  open: boolean
  mode: AuthDialogMode
  redirect: string
  notice: string
}

const OPEN_STATE_KEY = 'auth-dialog'

export function useAuthDialogState(): Ref<AuthDialogState> {
  return useState<AuthDialogState>(OPEN_STATE_KEY, () => ({ open: false, mode: 'login', redirect: '', notice: '' }))
}

// 打开弹窗：mode 缺省 login；redirect 为登录成功后的站内路径；notice 为表单顶部提示（如改密后的重新登录提示）
export function openAuthDialog(mode: AuthDialogMode = 'login', redirect = '', notice = ''): void {
  const state = useAuthDialogState()
  state.value = {
    open: true,
    mode: mode === 'register' ? 'register' : 'login',
    redirect: typeof redirect === 'string' ? redirect : '',
    notice: typeof notice === 'string' ? notice : '',
  }
}

export function closeAuthDialog(): void {
  const state = useAuthDialogState()
  if (!state.value.open) return
  state.value = { ...state.value, open: false, notice: '' }
}

export function switchAuthDialogMode(mode: AuthDialogMode): void {
  const state = useAuthDialogState()
  state.value = { ...state.value, mode, notice: '' }
}
