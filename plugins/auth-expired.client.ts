// 阶段 9：客户端 401 全局弹窗。仅客户端执行（.client.ts），服务端首屏仍按匿名处理，避免 SSR 弹窗与 hydration mismatch。
// 包装全局 $fetch：捕获非认证接口的 401 → 打开登录弹窗（同一时刻只弹一次）。
const AUTH_EXEMPT_PATHS = ['/api/auth/me', '/api/auth/login', '/api/auth/register']
const EXPIRED_NOTICE = '登录已过期，请重新登录'

type AnyFetch = (...args: never[]) => Promise<unknown>
interface FetchLike extends Function { raw?: unknown; native?: unknown; create?: (...a: unknown[]) => FetchLike }

function normalizePath(raw: string): string {
  const withoutOrigin = raw.replace(/^https?:\/\/[^/]+/i, '')
  return (withoutOrigin.split(/[?#]/)[0] || '/').replace(/\/+$/, '') || '/'
}

function requestPathOf(error: unknown): string {
  const candidate = error as { request?: unknown; response?: { url?: string } }
  const responseUrl = typeof candidate?.response?.url === 'string' ? candidate.response.url : ''
  if (responseUrl) return normalizePath(responseUrl)
  const request = candidate?.request
  if (typeof request === 'string') return normalizePath(request)
  if (request && typeof (request as { url?: unknown }).url === 'string') return normalizePath((request as { url: string }).url)
  return ''
}

function statusOf(error: unknown): number {
  const candidate = error as { statusCode?: number; status?: number; response?: { status?: number } }
  return candidate?.response?.status ?? candidate?.statusCode ?? candidate?.status ?? 0
}

export default defineNuxtPlugin(() => {
  const original = (globalThis as unknown as { $fetch?: AnyFetch }).$fetch
  if (!original) return

  const user = useAuthUser()
  const dialogState = useAuthDialogState()
  const expiredShown = useState<boolean>('auth-expired-shown', () => false)

  // 登录成功后复位：下一次会话过期还能再次提示
  watch(user, (value) => { if (value) expiredShown.value = false })

  function notifyExpired(error: unknown) {
    if (statusOf(error) !== 401) return
    const path = requestPathOf(error)
    if (AUTH_EXEMPT_PATHS.includes(path)) return
    if (dialogState.value.open || expiredShown.value) return
    expiredShown.value = true
    user.value = null
    const currentPath = useRoute()?.fullPath ?? ''
    openAuthDialog('login', currentPath, EXPIRED_NOTICE)
  }

  function wrap(instance: AnyFetch): AnyFetch {
    const wrapped = (async (...args: Parameters<AnyFetch>) => {
      try {
        return await instance(...args)
      } catch (error) {
        notifyExpired(error)
        throw error
      }
    }) as AnyFetch & FetchLike
    const source = instance as FetchLike
    wrapped.raw = source.raw
    wrapped.native = source.native
    wrapped.create = (...args: unknown[]) => {
      const factory = source.create
      if (typeof factory !== 'function') return wrapped
      return wrap(factory(...args) as AnyFetch)
    }
    return wrapped as AnyFetch
  }

  ;(globalThis as unknown as { $fetch?: AnyFetch }).$fetch = wrap(original as unknown as AnyFetch)
})
