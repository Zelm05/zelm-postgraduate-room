import { ROUTES, PRIMARY_NAV_KEYS, type NavKey } from './routes'

export interface NavConfigItem {
  key: string
  label: string
  to?: string
}

export interface NavItem {
  key: NavKey
  label: string
  path: string
}

// m14634 阶段 4：主导航标签的唯一映射；顺序与成员完全由 PRIMARY_NAV_KEYS（constants/routes.ts）派生，
// 不再维护第二份 key 数组（新增主导航只需改 PRIMARY_NAV_KEYS + 本映射）。
export const PRIMARY_NAV_LABELS: Record<(typeof PRIMARY_NAV_KEYS)[number], string> = {
  home: '首页',
  life: '生活记录',
  resources: '资料库',
  works: '项目作品',
  community: '公共空间',
  chat: '聊天',
  tools: '工具',
}

// 缺配置时的默认主导航顺序（IA.md v3.2 / D-041：7 项，新增「工具」）——由 PRIMARY_NAV_KEYS 生成
export const DEFAULT_NAV_ITEMS: NavConfigItem[] = PRIMARY_NAV_KEYS.map((key) => ({
  key,
  label: PRIMARY_NAV_LABELS[key],
}))

function isPrimaryKey(key: string): key is (typeof PRIMARY_NAV_KEYS)[number] {
  return (PRIMARY_NAV_KEYS as readonly string[]).includes(key)
}

function defaults(): NavItem[] {
  return DEFAULT_NAV_ITEMS.map((d) => ({ key: d.key as NavKey, label: d.label, path: ROUTES[d.key as (typeof PRIMARY_NAV_KEYS)[number]] }))
}

// nav.items → 导航项：始终按 7 个主导航 key 的固定顺序输出；配置里只用于覆盖同名 label，
// 未知/旧 key 一律跳过；href 一律由 ROUTES[key] 派生。
export function toNavItems(raw: unknown): NavItem[] {
  const labelByKey = new Map<string, string>()
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (!entry || typeof entry !== 'object') continue
      const key = (entry as NavConfigItem).key
      const label = (entry as NavConfigItem).label
      if (typeof key !== 'string' || !isPrimaryKey(key)) continue
      if (typeof label === 'string' && label.trim()) labelByKey.set(key, label.trim())
    }
  }
  return DEFAULT_NAV_ITEMS.map((d) => ({
    key: d.key as (typeof PRIMARY_NAV_KEYS)[number],
    label: labelByKey.get(d.key) ?? d.label,
    path: ROUTES[d.key as (typeof PRIMARY_NAV_KEYS)[number]],
  }))
}

// 用户菜单 / 移动端菜单统一入口（v6 D-044）：通知 / 我的 / 设置（管理员另有管理后台）；不再有「更多」标题
export interface UserMenuItem {
  key: string
  label: string
  path: string
  icon: 'bell' | 'user' | 'settings' | 'shield'
}

export function userMenuItems(isAdmin: boolean): UserMenuItem[] {
  const items: UserMenuItem[] = [
    { key: 'notifications', label: '通知', path: ROUTES.notifications, icon: 'bell' },
    { key: 'me', label: '我的', path: ROUTES.me, icon: 'user' },
    { key: 'settings', label: '设置', path: ROUTES.settings, icon: 'settings' },
  ]
  if (isAdmin) items.push({ key: 'admin', label: '管理后台', path: ROUTES.admin, icon: 'shield' })
  return items
}

// 当前页高亮判定：只命中一项（IA.md v2 §2.4）
// home 精确；life/works 覆盖详情前缀；其余精确；社区详情 /u/:userId 不属主导航
export function isNavActive(key: NavKey, path: string): boolean {
  if (key === 'home') return path === ROUTES.home
  if (key === 'life') return path === ROUTES.life || path.startsWith(ROUTES.life + '/')
  if (key === 'works') return path === ROUTES.works || path.startsWith(ROUTES.works + '/')
  const target = ROUTES[key]
  if (typeof target !== 'string' || target.includes(':')) return false
  return path === target || path.startsWith(target + '/')
}
