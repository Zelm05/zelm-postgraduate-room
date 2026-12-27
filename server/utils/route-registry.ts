// 路由登记表一致性校验（m14200 阶段 A）：Nitro 文件路由 → METHOD /api/... 模板，对账只读白名单与限流表。
// 仅被 tests 与构建前检查引用，不进入 Worker 运行时请求路径。
import fs from 'node:fs'
import path from 'node:path'
import { compileRouteTemplate } from './write-route-registry'
export { compileRouteTemplate }

export const WRITE_HTTP_METHODS = ['POST', 'PUT', 'DELETE', 'PATCH'] as const

export interface ApiHandlerRoute {
  file: string
  method: string
  path: string
}

export interface WriteTemplate {
  method: string
  path: string
}

export interface RateLimitRuleLike {
  id: string
  methods: readonly string[]
  match: { kind: 'path'; value: string } | { kind: 'regex'; source: string }
}

const METHOD_FILE_RE = /\.(get|post|put|delete|patch|head|options)\.(?:ts|js|mjs)$/i

/** 把 Nitro 文件路由（相对 server/api 的路径）转成 { method, path }，如 posts/[id]/like.post.ts → POST /api/posts/:id/like */
export function handlerRouteFromApiPath(relativeToApi: string): ApiHandlerRoute | null {
  const normalized = relativeToApi.replace(/\\/g, '/').replace(/^\.?\/+/, '')
  const m = METHOD_FILE_RE.exec(normalized)
  if (!m) return null
  const method = m[1]!.toUpperCase()
  // 去掉 ".post" 方法后缀，再按 Nitro 规则把 [id] / [...rest] 转成 :id / :rest，index 段丢弃
  const withoutMethod = normalized.replace(/\.(get|post|put|delete|patch|head|options)\.(?:ts|js|mjs)$/i, '')
  const segs = withoutMethod.split('/').filter(Boolean)
  const out: string[] = []
  for (const seg of segs) {
    if (/^index$/i.test(seg)) continue
    const dynamic = /^\[(?:\.\.\.)?(.+?)\]$/.exec(seg)
    out.push(dynamic ? ':' + dynamic[1] : seg)
  }
  return { file: 'server/api/' + normalized, method, path: '/api' + (out.length ? '/' + out.join('/') : '') }
}

export function scanApiHandlers(apiDir: string, rootDir: string = process.cwd()): ApiHandlerRoute[] {
  const routes: ApiHandlerRoute[] = []
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else {
        const rel = path.relative(apiDir, full).replace(/\\/g, '/')
        const route = handlerRouteFromApiPath(rel)
        if (route) routes.push({ ...route, file: path.relative(rootDir, full).replace(/\\/g, '/') })
      }
    }
  }
  walk(apiDir)
  return routes.sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method))
}

/** 模板规范化：每个 :param 段统一成 ':'，用于跨来源比较 */
export function canonicalRoutePath(template: string): string {
  return template.split('/').map((seg) => (seg.startsWith(':') ? ':' : seg)).join('/')
}

/** 用 handler 模板生成一个具体样例路径（:param → 1），供正则型限流规则测试匹配 */
export function samplePathForTemplate(template: string): string {
  return template.split('/').map((seg) => (seg.startsWith(':') ? '1' : seg)).join('/')
}

export interface RouteAuditInput {
  handlers: ApiHandlerRoute[]
  authWriteRoutes: Record<string, string[]>
  writeTemplates: WriteTemplate[]
  rateLimitRules: readonly RateLimitRuleLike[]
}

export interface RouteAuditResult {
  writeHandlers: string[]
  unregisteredWriteHandlers: string[]
  deadWhitelistRules: string[]
  mismatchedAuthRules: string[]
  deadRateLimitRules: string[]
  rateLimitedHandlers: string[]
  uncoveredWriteHandlers: string[]
}

export function auditRouteRegistry(input: RouteAuditInput): RouteAuditResult {
  const { handlers, authWriteRoutes, writeTemplates, rateLimitRules } = input
  const writeHandlers = handlers.filter((h) => (WRITE_HTTP_METHODS as readonly string[]).includes(h.method))
  const allRules: Array<{ key: string; method: string; path: string }> = []
  for (const [pp, methods] of Object.entries(authWriteRoutes)) for (const method of methods) allRules.push({ key: 'AUTH ' + method + ' ' + pp, method: method.toUpperCase(), path: pp })
  for (const t of writeTemplates) allRules.push({ key: t.method.toUpperCase() + ' ' + t.path, method: t.method.toUpperCase(), path: t.path })

  const ruleRegexes = allRules.map((r) => ({ ...r, re: compileRouteTemplate(r.path) }))
  const unregisteredWriteHandlers = writeHandlers
    .filter((h) => !ruleRegexes.some((r) => r.method === h.method && r.re.test(h.path)))
    .map((h) => h.method + ' ' + h.path)

  const handlerKeys = new Set(handlers.map((h) => h.method + ' ' + canonicalRoutePath(h.path)))
  const deadWhitelistRules = ruleRegexes
    .filter((r) => !handlerKeys.has(r.method + ' ' + canonicalRoutePath(r.path)))
    .map((r) => r.key)

  // 认证白名单仅允许 POST；若登记了非 POST 方法即视为错配
  const mismatchedAuthRules = Object.entries(authWriteRoutes)
    .filter(([, methods]) => methods.some((m) => m.toUpperCase() !== 'POST'))
    .map(([pp]) => pp)

  const ruleMatches = (rule: RateLimitRuleLike, h: ApiHandlerRoute) => {
    if (!rule.methods.includes(h.method)) return false
    const sample = samplePathForTemplate(h.path)
    return rule.match.kind === 'path' ? sample === rule.match.value : new RegExp(rule.match.source).test(sample)
  }

  const deadRateLimitRules: string[] = []
  for (const rule of rateLimitRules) {
    if (!handlers.some((h) => ruleMatches(rule, h))) deadRateLimitRules.push(rule.id)
  }

  const rateLimitedHandlers = handlers.filter((h) => rateLimitRules.some((rule) => ruleMatches(rule, h)))
  const rateLimitedKeys = new Set(rateLimitedHandlers.map((h) => h.method + ' ' + h.path))
  const uncoveredWriteHandlers = writeHandlers.filter((h) => !rateLimitedKeys.has(h.method + ' ' + h.path)).map((h) => h.method + ' ' + h.path)

  return {
    writeHandlers: writeHandlers.map((h) => h.method + ' ' + h.path),
    unregisteredWriteHandlers,
    deadWhitelistRules,
    mismatchedAuthRules,
    deadRateLimitRules,
    rateLimitedHandlers: rateLimitedHandlers.map((h) => h.method + ' ' + h.path),
    uncoveredWriteHandlers,
  }
}
