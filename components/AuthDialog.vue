<script setup lang="ts">
// 全站登录 / 注册弹窗（v5 D-043；v8 改昵称+密码登录，注册需输入两次密码）：全屏遮罩 + 登录/注册切换 tab；复用 composables/useAuth.ts 与 POST /api/auth/*
// Esc 关闭、遮罩点击关闭、焦点进入首个字段、Tab 焦点循环、关闭后焦点归还触发元素；登录成功按 ?redirect= 站内安全跳转。
import { DEFAULT_AVATAR } from '~/constants/profile'
import { ROUTES, isPrimaryNavPath, safeRedirectPath } from '~/constants/routes'
import { useAuth, useAuthUser } from '~/composables/useAuth'
import {
  closeAuthDialog,
  switchAuthDialogMode,
  useAuthDialogState,
  type AuthDialogMode,
} from '~/composables/useAuthDialog'

const state = useAuthDialogState()
const route = useRoute()
const user = useAuthUser()
const { login, register } = useAuth()

const root = ref<HTMLElement | null>(null)
const loginNameInput = ref<HTMLInputElement | null>(null)
let lastFocused: HTMLElement | null = null

const mode = computed<AuthDialogMode>(() => state.value.mode)
const isLogin = computed(() => mode.value === 'login')
const titleId = 'auth-dialog-title'

// 表单字段
const nickname = ref('')
const password = ref('')
const confirmPassword = ref('')
const avatarUrl = ref(DEFAULT_AVATAR)
const formError = ref('')
const submitting = ref(false)

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string } }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

function resetForm() {
  nickname.value = ''
  password.value = ''
  confirmPassword.value = ''
  avatarUrl.value = DEFAULT_AVATAR
  formError.value = ''
}

function validate(): string {
  const nick = nickname.value.trim()
  if (!nick) return '请填写昵称'
  if (Array.from(nick).length > 20) return '昵称最多 20 个字符'
  if (!password.value) return '请填写密码'
  if (!isLogin.value) {
    if (password.value.length < 8) return '密码至少 8 位'
    if (!/[A-Za-z]/.test(password.value) || !/[0-9]/.test(password.value)) return '密码需同时包含字母与数字'
    if (!confirmPassword.value) return '请再次输入密码'
    if (confirmPassword.value !== password.value) return '两次输入的密码不一致'
  }
  return ''
}

function switchMode(next: AuthDialogMode) {
  if (submitting.value || next === mode.value) return
  state.value = { ...state.value, mode: next, notice: '' }
  formError.value = ''
  nextTick(() => loginNameInput.value?.focus())
}

async function finishAuth() {
  const redirect = state.value.redirect
  const target = safeRedirectPath(redirect, '')
  const current = route.fullPath
  closeAuthDialog()
  if (target && target !== current) {
    // v10 D-048：仅当前页与目标页同属主导航主界面时 replace，其余 push
    const samePrimarySet = isPrimaryNavPath(route.path) && isPrimaryNavPath(target)
    await navigateTo(target, { replace: samePrimarySet })
    return
  }
  // 未指定跳转或就在当前页：重新加载当前页，让受保护页按已登录状态取数
  if (redirect) {
    window.location.reload()
    return
  }
  // 首页等公开页：当前页已渲染，登录态由 useAuthUser 响应式更新即可；若从受保护页触发则刷新当前页取数
  const path = route.path
  const isProtected = path === ROUTES.chat || path === ROUTES.settings || path === ROUTES.me || path === ROUTES.notifications || path.startsWith(ROUTES.me + '/') || path.startsWith(ROUTES.admin) || path === ROUTES.community + '/new'
  if (isProtected) window.location.reload()
}

async function onSubmit() {
  if (submitting.value) return
  formError.value = ''
  const problem = validate()
  if (problem) {
    formError.value = problem
    return
  }
  submitting.value = true
  try {
    if (isLogin.value) {
      await login({ nickname: nickname.value.trim(), password: password.value })
    } else {
      await register({ nickname: nickname.value.trim(), password: password.value, confirmPassword: confirmPassword.value, avatar_url: avatarUrl.value })
    }
    password.value = ''
    confirmPassword.value = ''
    await finishAuth()
  } catch (error) {
    formError.value = apiMessage(error, isLogin.value ? '登录失败，请稍后再试' : '注册失败，请稍后再试')
  } finally {
    submitting.value = false
  }
}

// 每次打开：记录触发焦点、重置表单、聚焦首个输入
watch(
  () => state.value.open,
  (open, wasOpen) => {
    if (open && !wasOpen) {
      lastFocused = (typeof document !== 'undefined' ? document.activeElement : null) as HTMLElement | null
      resetForm()
      nextTick(() => loginNameInput.value?.focus())
    } else if (!open && wasOpen) {
      password.value = ''
      confirmPassword.value = ''
      formError.value = ''
      nextTick(() => lastFocused?.focus?.())
    }
  },
)

function focusables(): HTMLElement[] {
  if (!root.value) return []
  return Array.from(root.value.querySelectorAll<HTMLElement>(
    'button:not([disabled]), input:not([disabled]), [href], select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  )).filter((el) => el.offsetParent !== null || el === document.activeElement)
}

function onKeydown(event: KeyboardEvent) {
  if (!state.value.open) return
  if (event.key === 'Escape') {
    event.preventDefault()
    if (!submitting.value) closeAuthDialog()
    return
  }
  if (event.key === 'Tab') {
    const items = focusables()
    if (!items.length) return
    const first = items[0]!
    const last = items[items.length - 1]!
    const active = document.activeElement as HTMLElement | null
    if (event.shiftKey && (active === first || !root.value?.contains(active))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))

function onBackdrop(event: MouseEvent) {
  if (submitting.value) return
  if (event.target === event.currentTarget) closeAuthDialog()
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="state.open"
      class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-overlay/65 p-4"
      role="presentation"
      @click="onBackdrop"
    >
      <div
        ref="root"
        class="max-h-[calc(100vh-4rem)] w-full max-w-md overflow-y-auto rounded-xl border border-border-glass/20 bg-surface p-5 shadow-lg md:p-6"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
      >
        <div class="flex items-start justify-between gap-4">
          <h2 :id="titleId" class="font-serif text-h2 text-ink">{{ isLogin ? '登录' : '注册' }}</h2>
          <button
            type="button"
            class="inline-flex min-h-touch min-w-touch items-center justify-center rounded-pill text-ink-soft transition-colors hover:bg-accent-soft hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
            aria-label="关闭"
            :disabled="submitting"
            @click="closeAuthDialog"
          >
            <BaseIcon name="close" size="sm" />
          </button>
        </div>

        <div role="tablist" aria-label="登录或注册" class="mt-4 grid grid-cols-2 gap-1 rounded-pill border border-border bg-surface-muted p-1">
          <button
            type="button"
            role="tab"
            :aria-selected="isLogin ? 'true' : 'false'"
            :tabindex="isLogin ? 0 : -1"
            class="min-h-touch rounded-pill text-small font-medium transition-colors focus-visible:outline-none focus-visible:shadow-focus"
            :class="isLogin ? 'bg-surface text-ink shadow-sm' : 'text-ink-soft hover:text-ink'"
            @click="switchMode('login')"
          >
            登录
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="!isLogin ? 'true' : 'false'"
            :tabindex="!isLogin ? 0 : -1"
            class="min-h-touch rounded-pill text-small font-medium transition-colors focus-visible:outline-none focus-visible:shadow-focus"
            :class="!isLogin ? 'bg-surface text-ink shadow-sm' : 'text-ink-soft hover:text-ink'"
            @click="switchMode('register')"
          >
            注册
          </button>
        </div>

        <p
          v-if="state.notice"
          role="status"
          class="mt-4 rounded-md bg-accent-soft px-4 py-2 text-small text-ink"
        >{{ state.notice }}</p>

        <form class="mt-4 flex flex-col gap-4" novalidate @submit.prevent="onSubmit">
          <div class="flex flex-col gap-1">
            <label for="auth-nickname" class="text-small font-medium text-ink">昵称</label>
            <input
              id="auth-nickname"
              ref="loginNameInput"
              v-model="nickname"
              type="text"
              name="nickname"
              :autocomplete="isLogin ? 'username' : 'nickname'"
              maxlength="20"
              required
              class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
            >
          </div>

          <div class="flex flex-col gap-1">
            <label for="auth-password" class="text-small font-medium text-ink">密码</label>
            <input
              id="auth-password"
              v-model="password"
              type="password"
              name="password"
              :autocomplete="isLogin ? 'current-password' : 'new-password'"
              required
              class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
            >
            <p v-if="!isLogin" class="text-caption text-ink-faint">至少 8 位，且同时包含字母与数字。</p>
          </div>

          <AvatarPicker v-if="!isLogin" v-model="avatarUrl" label="选择头像" />

          <div v-if="!isLogin" class="flex flex-col gap-1">
            <label for="auth-password-confirm" class="text-small font-medium text-ink">确认密码</label>
            <input
              id="auth-password-confirm"
              v-model="confirmPassword"
              type="password"
              name="confirm-password"
              autocomplete="new-password"
              required
              class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
            >
          </div>

          <p v-if="formError" role="alert" class="rounded-md border border-danger px-4 py-2 text-small text-danger">{{ formError }}</p>

          <BaseButton type="submit" variant="primary" class="w-full" :disabled="submitting">
            {{ submitting ? (isLogin ? '登录中…' : '注册中…') : isLogin ? '登录' : '注册并登录' }}
          </BaseButton>
        </form>
      </div>
    </div>
  </Teleport>
</template>