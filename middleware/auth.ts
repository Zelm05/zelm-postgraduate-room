// 页面级认证中间件（R5 D-029 / v5 D-043）：页面 meta.requiresAuth 为真（或路径命中 AUTH_REQUIRED_PATTERNS）时需要登录；
// 未登录 → 打开全站登录弹窗（不跳转，留在当前页）；已登录但角色不是 admin/owner 访问 admin 路径 → 403 错误页。
// 不改变任何服务端 API 的认证逻辑；这里只负责页面导航。
import {
  isAdminPath,
  isAuthRequiredPath,
} from '~/constants/routes'
import { resolveAuthUser } from '~/composables/useAuth'
import { openAuthDialog } from '~/composables/useAuthDialog'

export default defineNuxtRouteMiddleware(async (to) => {
  const meta = to.meta as { requiresAuth?: boolean; requiresAdmin?: boolean }
  const needsAuth = meta.requiresAuth === true || isAuthRequiredPath(to.fullPath)
  const needsAdmin = meta.requiresAdmin === true || isAdminPath(to.fullPath)
  if (!needsAuth && !needsAdmin) return

  const user = await resolveAuthUser()
  if (!user) {
    // v5 D-043：不跳转、不中断导航 —— 留在当前页并打开全站登录弹窗（SSR 首屏也能渲染当前页，客户端接管弹窗）
    openAuthDialog('login', to.fullPath)
    return
  }
  if (needsAdmin && user.role !== 'owner' && user.role !== 'admin') {
    return abortNavigation(
      createError({ statusCode: 403, statusMessage: 'Forbidden', message: '需要管理员权限' }),
    )
  }
})
