// 认证中间件：为带 zelm_session 的请求解析当前用户并挂到 event.context（带请求内缓存，不拦截）
// 守卫由路由/页面显式调用 requireUser / requireAdmin（server/utils/auth.ts），避免误伤公开只读页面与 API。
export default defineEventHandler(async (event) => {
  const hasCookie = Boolean(getCookie(event, 'zelm_session'))
  if (!hasCookie) return
  await getCurrentUser(event)
})
