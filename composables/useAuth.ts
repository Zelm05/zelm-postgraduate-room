import type { Ref } from 'vue'
import type { AuthUser } from '~/types/content'

// 布局壳共享的登录用户状态：SSR 由 layouts/default.vue 预取后写入（useState 进 payload），
// 登录/注册/退出后由页面与 AppUserMenu 直接更新，不额外请求认证接口。
export function useAuthUser(): Ref<AuthUser | null> {
  return useState<AuthUser | null>('auth-user', () => null)
}

// 服务端首屏/路由中间件用：确保用户状态已解析（只查询一次 GET /api/auth/me，401 视为未登录）。
// 客户端复用 useState（SSR payload 已带 auth-resolved 状态），不再重复请求。
export async function resolveAuthUser(): Promise<AuthUser | null> {
  const user = useAuthUser()
  const resolved = useState<boolean>('auth-resolved', () => false)
  if (resolved.value) return user.value ?? null
  resolved.value = true
  try {
    const fetcher = import.meta.server ? useRequestFetch() : $fetch
    const res = await (fetcher as typeof $fetch)<{ data: { user: AuthUser } }>('/api/auth/me')
    user.value = res.data.user
  } catch {
    user.value = null
  }
  return user.value ?? null
}

// v8：登录标识为昵称（不再使用邮箱）
export interface AuthCredentials {
  nickname: string
  password: string
}

export interface RegisterPayload extends AuthCredentials {
  confirmPassword: string
  avatar_url?: string
}

// 客户端认证封装（R5）：登录 / 注册 / 退出 / 刷新当前用户；统一使用 JSON 请求并同步 useAuthUser。
export function useAuth() {
  const user = useAuthUser()
  const resolved = useState<boolean>('auth-resolved', () => false)
  const isAdmin = computed(() => user.value?.role === 'owner' || user.value?.role === 'admin')

  async function login(credentials: AuthCredentials): Promise<AuthUser> {
    const res = await $fetch<{ data: { user: AuthUser } }>('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { nickname: credentials.nickname.trim(), password: credentials.password },
    })
    user.value = res.data.user
    resolved.value = true
    return res.data.user
  }

  async function register(payload: RegisterPayload): Promise<AuthUser> {
    const res = await $fetch<{ data: { user: AuthUser } }>('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        nickname: payload.nickname.trim(),
        password: payload.password,
        confirm_password: payload.confirmPassword,
        ...(payload.avatar_url ? { avatar_url: payload.avatar_url } : {}),
      },
    })
    user.value = res.data.user
    resolved.value = true
    return res.data.user
  }

  async function logout(): Promise<void> {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // 退出接口幂等：无论服务端结果如何，客户端状态都切回未登录
    } finally {
      user.value = null
      resolved.value = true
    }
  }

  async function refresh(): Promise<AuthUser | null> {
    try {
      const res = await $fetch<{ data: { user: AuthUser } }>('/api/auth/me')
      user.value = res.data.user
      resolved.value = true
      return res.data.user
    } catch {
      user.value = null
      resolved.value = true
      return null
    }
  }

  return { user, isAdmin, login, register, logout, refresh }
}