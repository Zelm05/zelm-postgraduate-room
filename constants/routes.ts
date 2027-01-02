// 路由与静态资源常量（D-002 / D-005 / IA.md v2 §2.2 / D-027）
// 迁移子域或前缀时只改 ROUTE_PREFIX 与 ASSET_BASE 两个常量；页面与组件只引用 ROUTES.*，不写死路径字符串。
// 原内容站页面在 ROUTE_PREFIX 下；v2 社区新页走顶层路径。
export const ROUTE_PREFIX = '/study-room'

// 静态资源基础 URL（当前部署在域名根，空串）；本地图片统一为 ASSET_BASE + '/images/' + 相对路径
export const ASSET_BASE = ''

export const ROUTES = {
  // 原内容站（URL 不变）
  home: '/',
  life: ROUTE_PREFIX + '/life',
  lifeDetail: ROUTE_PREFIX + '/life/:slug',
  resources: ROUTE_PREFIX + '/resources',
  works: ROUTE_PREFIX + '/works',
  // 作品详情（D-019）：works 表无 slug 列，:slug 即 works.id 的十进制字符串
  workDetail: ROUTE_PREFIX + '/works/:slug',
  // v2 社区顶层路由（R5+ 落页面；本轮仅常量与导航）
  community: '/community',
  chat: '/chat',
  notifications: '/notifications',
  me: '/me',
  userProfile: '/u/:userId',
  settings: '/settings',
  admin: '/admin',
  adminAnnouncements: '/admin/announcements',
  meFavorites: '/me/favorites',
  adminReports: '/admin/reports',
  adminDashboard: '/admin/dashboard',

  tools: '/tools',
} as const

export type NavKey = keyof typeof ROUTES

// 主导航 key（nav.items 只认这 7 个；其余路由归入「更多」菜单）
export const PRIMARY_NAV_KEYS = ['home', 'life', 'resources', 'works', 'community', 'chat', 'tools'] as const

// v10 D-048：主导航集合的路径形式（7 个主界面），用于浏览器回退优化：
// 当前与目标都在主界面 → replace（不堆积 history）；其余（详情/设置/个人/通知/后台等）→ push；非主界面回主界面 → push。
export const PRIMARY_NAV_PATHS: readonly string[] = PRIMARY_NAV_KEYS.map((k) => ROUTES[k])

function pathnameOnly(path: string): string {
  const noHash = path.split('#')[0] ?? ''
  const noQuery = noHash.split('?')[0] ?? ''
  return noQuery || '/'
}

export function isPrimaryNavPath(path: string): boolean {
  const p = pathnameOnly(path || '/')
  const normalized = p.length > 1 ? p.replace(/\/+$/, '') : p
  return PRIMARY_NAV_PATHS.includes(normalized)
}

// 由 slug 派生日记详情路径（供阶段 11 详情页链接使用）
export function diaryDetailPath(slug: string): string {
  return ROUTE_PREFIX + '/life/' + slug
}

// 由作品标识（id 字符串）派生作品详情路径（D-019 / 阶段 13）
export function workDetailPath(slug: string | number): string {
  return ROUTE_PREFIX + '/works/' + String(slug)
}

// 用户主页路径（R5+ 业务使用）
export function userProfilePath(userId: string | number): string {
  return '/u/' + String(userId)
}

// —— 页面级路由中间件的认证标注（R5，D-029）——
// 中间件 middleware/auth.ts 读 route.meta.requiresAuth；未登录时打开全站登录弹窗（v5 / D-042）。
// 路径判定 fallback：页面尚未挂 definePageMeta 时中间件按路径生效；页面挂 meta 后以 meta 为准。
export const ROUTE_AUTH_META = {
  home: { requiresAuth: false, requiresAdmin: false },
  life: { requiresAuth: false, requiresAdmin: false },
  lifeDetail: { requiresAuth: false, requiresAdmin: false },
  resources: { requiresAuth: false, requiresAdmin: false },
  works: { requiresAuth: false, requiresAdmin: false },
  workDetail: { requiresAuth: false, requiresAdmin: false },
  userProfile: { requiresAuth: false, requiresAdmin: false },
  community: { requiresAuth: false, requiresAdmin: false },
  communityDetail: { requiresAuth: false, requiresAdmin: false },
  communityNew: { requiresAuth: true, requiresAdmin: false },
  chat: { requiresAuth: true, requiresAdmin: false },
  chatDetail: { requiresAuth: true, requiresAdmin: false },
  chatWith: { requiresAuth: true, requiresAdmin: false },
  notifications: { requiresAuth: true, requiresAdmin: false },
  me: { requiresAuth: true, requiresAdmin: false },
  myBadges: { requiresAuth: true, requiresAdmin: false },
  myFavorites: { requiresAuth: true, requiresAdmin: false },
  adminReports: { requiresAuth: true, requiresAdmin: true },
  adminDashboard: { requiresAuth: true, requiresAdmin: true },
  settings: { requiresAuth: true, requiresAdmin: false },
  admin: { requiresAuth: true, requiresAdmin: true },
  tools: { requiresAuth: false, requiresAdmin: false },
} as const

export type AuthRouteName = keyof typeof ROUTE_AUTH_META

// 需要登录的路径模式（middleware/auth.ts 兜底；:param 匹配单个路径段，后缀 * 匹配任意子路径）
export const AUTH_REQUIRED_PATTERNS = [
  ROUTES.community + '/new',
  ROUTES.chat,
  ROUTES.chat + '/:param',
  ROUTES.notifications,
  ROUTES.me,
  ROUTES.me + '/:param',
  ROUTES.settings,
  ROUTES.admin,
  ROUTES.admin + '/:param*',
] as const

// 管理后台前缀（需管理员/站长角色）
export const ADMIN_PATTERNS = [ROUTES.admin, ROUTES.admin + '/:param*'] as const

export function matchPattern(pattern: string, pathname: string): boolean {
  const pSegs = pattern.split('/').filter(Boolean)
  const sSegs = pathname.split('/').filter(Boolean)
  for (let i = 0; i < pSegs.length; i++) {
    const seg = pSegs[i]!
    if (seg.endsWith('*')) return true
    if (i >= sSegs.length) return false
    if (!seg.startsWith(':') && seg !== sSegs[i]) return false
  }
  return pSegs.length === sSegs.length
}

function pathOnly(path: string): string {
  const q = path.indexOf('?')
  return q === -1 ? path : path.slice(0, q)
}

export function isAuthRequiredPath(path: string): boolean {
  const pathname = pathOnly(path) || '/'
  return AUTH_REQUIRED_PATTERNS.some((pattern) => matchPattern(pattern, pathname))
}

export function isAdminPath(path: string): boolean {
  const pathname = pathOnly(path) || '/'
  return ADMIN_PATTERNS.some((pattern) => matchPattern(pattern, pathname))
}

// 站内安全跳转（m14200 阶段 A2 加固）：只接受同源相对路径。
// 拒绝 //evil.com、/\\evil.com、/%2f%2fevil.com、%5c、协议相对、绝对 URL、控制字符与换行；
// 用固定虚拟源解析校验 origin，返回 pathname + search + hash；非法一律返回 fallback。
const SAFE_REDIRECT_ORIGIN = 'https://internal.invalid'
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/

export function safeRedirectPath(value: unknown, fallback: string = ROUTES.home): string {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string' || raw.length === 0) return fallback
  if (CONTROL_CHAR_RE.test(raw)) return fallback
  if (raw.includes('\\')) return fallback
  if (!raw.startsWith('/') || raw.startsWith('//')) return fallback
  // 编码绕过：%2f / %5c（大小写）出现在原始路径前缀（如 /%2f%2fevil）时拒绝；query/hash 里的编码值不受影响
  const rawPath = raw.split(/[?#]/)[0] ?? ''
  if (/%2f|%5c/i.test(rawPath)) return fallback
  let parsed: URL
  try {
    parsed = new URL(raw, SAFE_REDIRECT_ORIGIN)
  } catch {
    return fallback
  }
  if (parsed.origin !== SAFE_REDIRECT_ORIGIN) return fallback
  const result = parsed.pathname + parsed.search + parsed.hash
  if (!result.startsWith('/') || result.startsWith('//')) return fallback
  return result
}

// 内容链接解析（resources.url 等，DATABASE.md §2.7）：http(s):// 外链原样；站内相对路径拼 ASSET_BASE + '/' + 值
export function resolveContentUrl(value: string): string {
  if (!value) return ''
  if (/^https?:\/\//i.test(value)) return value
  return ASSET_BASE + '/' + value.replace(/^\/+/, '')
}

// 图片 / 资料链接解析：http(s):// 外链原样；本地相对路径拼 ASSET_BASE + '/images/' + 值；空串返回空串（DATABASE.md §2.7）
export function resolveAssetPath(value: string): string {
  if (!value) return ''
  if (/^https?:\/\//i.test(value)) return value
  const relative = value.replace(/^\/+/, '')
  return ASSET_BASE + '/images/' + relative
}
// m14634 阶段 3：私域页（不收录）robots 前缀；页面 robots 由 layouts/default.vue 按当前路径输出
export const PRIVATE_ROBOTS_PREFIXES = ['/admin', '/settings', '/me', '/chat', '/notifications', '/tools'] as const

// 阶段 5：canonical 只保留白名单查询参数（规范化后），其余 query 一律剔除；空参数不拼 '?'
export const CANONICAL_QUERY_KEYS = ['page', 'sort', 'tag', 'kind', 'q'] as const

export function canonicalPathWithQuery(fullPath: string): string {
  const raw = fullPath || '/'
  const noHash = raw.split('#')[0] ?? ''
  const qIndex = noHash.indexOf('?')
  const rawPath = qIndex === -1 ? noHash : noHash.slice(0, qIndex)
  const query = qIndex === -1 ? '' : noHash.slice(qIndex + 1)
  const normalizedPath = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') || '/' : '/'
  const params = new URLSearchParams(query)
  const parts: string[] = []
  for (const key of CANONICAL_QUERY_KEYS) {
    // 同一键重复出现时取第一个合法值（page 取第一个 >= 1 的整数），空值与非法值丢弃
    for (const rawValue of params.getAll(key)) {
      const value = rawValue.trim()
      if (!value) continue
      if (key === 'page') {
        const n = Number(value)
        if (!Number.isFinite(n)) continue
        const page = Math.trunc(n)
        if (page < 1) continue
        parts.push('page=' + String(page))
        break
      }
      parts.push(key + '=' + encodeURIComponent(value))
      break
    }
  }
  return normalizedPath + (parts.length ? '?' + parts.join('&') : '')
}

export function isPrivateRobotsPath(path: string): boolean {
  const p = pathnameOnly(path || '/')
  const normalized = p.length > 1 ? p.replace(/\/+$/, '') : p
  return PRIVATE_ROBOTS_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(prefix + '/'))
}
