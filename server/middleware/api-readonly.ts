// 对外接口只读守卫（D-003 / IA.md §6 / D-029）：/api/** 默认只允许 GET / HEAD，其余方法 405 并带 Allow 头。
// v2 R2 认证写路由 + v2 R5 业务写路由均按「路径 + 方法」显式白名单（逐个登记，不做前缀通配），白名单外的写方法仍 405。
// 认证路由（/api/auth/*）只认登记的 POST，GET 同样 405；业务路由允许 GET/HEAD 只读，写方法须命中登记。
import { createError, setResponseHeader, type H3Event } from 'h3'
import { AUTH_WRITE_ROUTES, WRITE_ROUTE_TEMPLATES, compileRouteTemplate } from '../utils/write-route-registry'

const WRITE_ROUTES = WRITE_ROUTE_TEMPLATES.map((rule) => ({
  method: rule.method,
  pattern: compileRouteTemplate(rule.path),
}))

function pathnameOf(event: H3Event): string {
  const raw = event.path || ''
  const q = raw.indexOf('?')
  return q === -1 ? raw : raw.slice(0, q)
}

export default defineEventHandler((event) => {
  const path = pathnameOf(event)
  if (!path.startsWith('/api/')) return
  const method = event.method.toUpperCase()

  const authMethods = AUTH_WRITE_ROUTES[path]
  if (authMethods) {
    if (authMethods.includes(method)) return
    setResponseHeader(event, 'Allow', authMethods.join(', '))
    throw createError({ statusCode: 405, statusMessage: 'Method Not Allowed', message: 'Method Not Allowed' })
  }

  const matchedMethods = WRITE_ROUTES.filter((rule) => rule.pattern.test(path)).map((rule) => rule.method)

  if (method === 'GET' || method === 'HEAD') return

  if (matchedMethods.includes(method)) return

  setResponseHeader(event, 'Allow', ['GET', ...new Set(matchedMethods)].join(', '))
  throw createError({ statusCode: 405, statusMessage: 'Method Not Allowed', message: 'Read-only API' })
})