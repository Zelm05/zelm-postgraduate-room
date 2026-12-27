import type { AdminContentType, SiteConfigFieldKey } from '~/types/content'
import { DEFAULT_NAV_ITEMS } from './nav'
import { PRIMARY_NAV_KEYS } from './routes'

// v2 R9 管理后台常量（D-033）：页面与 API 共用，不含任何 DB 访问

export const ADMIN_ROLE_LABELS: Record<'owner' | 'admin' | 'user', string> = {
  owner: '站长',
  admin: '管理员',
  user: '普通用户',
}

export const ADMIN_STATUS_LABELS: Record<'active' | 'banned' | 'deleted', string> = {
  active: '正常',
  banned: '已禁用',
  deleted: '已删除',
}

export const ADMIN_USER_PAGE_SIZE = 10

// 公告管理（阶段 6）：标题上限与帖子标题一致（1–80），正文 1–1000 个字符
export const ADMIN_ANNOUNCEMENT_TITLE_MAX = 80
export const ADMIN_ANNOUNCEMENT_CONTENT_MAX = 1000

export const ADMIN_CONTENT_TAB_KEYS: AdminContentType[] = ['posts', 'comments', 'diaries', 'resources', 'works']

// 内容管理每页条数（阶段 9：与用户管理同一分页尺度）
export const ADMIN_CONTENT_PAGE_SIZE = 10

export const ADMIN_CONTENT_TAB_LABELS: Record<AdminContentType, string> = {
  posts: '帖子',
  comments: '评论',
  diaries: '日记',
  resources: '资料',
  works: '作品',
}

export const ADMIN_CONTENT_TAB_HINTS: Record<AdminContentType, string> = {
  posts: '列出全部未删除帖子，删除为软删（status=deleted）；正文附件同步清理。',
  comments: '列出帖子评论，删除后同步回写帖子评论数；正文附件同步清理。',
  diaries: '列出全部日记，删除为物理删除；正文附件同步清理。',
  resources: '列出全部资料，删除为物理删除；资料链接对应的附件同步清理。',
  works: '列出全部项目作品，删除为物理删除；正文附件与封面同步清理。',
}

// 站点配置白名单（只允许更新这些 site_config.config_key，其余一律拒绝）
export type SiteConfigFieldKind = 'string' | 'text' | 'lines' | 'date' | 'number' | 'nav'

export interface SiteConfigField {
  key: SiteConfigFieldKey
  label: string
  hint: string
  kind: SiteConfigFieldKind
  valueType: 'string' | 'json' | 'number'
  max?: number
  min?: number
  rows?: number
}

export const SITE_CONFIG_FIELDS: SiteConfigField[] = [
  { key: 'site.title', label: '站点标题', hint: '显示在浏览器标题与页脚，1–60 个字符。', kind: 'string', valueType: 'string', max: 60, min: 1 },
  { key: 'site.slogan', label: '站点默认 slogan', hint: '首页随机候选未命中时的兜底句，可留空。', kind: 'string', valueType: 'string', max: 120 },
  { key: 'site.description', label: '站点描述', hint: '用于 meta description，可留空，最多 200 个字符。', kind: 'text', valueType: 'string', max: 200, rows: 2 },
  { key: 'home.hero.subtitle', label: '首页副标题', hint: '可留空；留空时首页显示随机 slogan。', kind: 'string', valueType: 'string', max: 120 },
  { key: 'home.hero.note', label: '首页提示语', hint: '可留空，最多 120 个字符。', kind: 'string', valueType: 'string', max: 120 },
  { key: 'home.hero.slogans', label: '首页随机 slogan 候选', hint: '每行一条，1–20 条，每条不超过 60 个字符；重复项会去重。', kind: 'lines', valueType: 'json' },
  { key: 'home.countdown.date', label: '倒计时日期', hint: '格式 YYYY-MM-DD，可留空；过期后首页倒计时自动隐藏。', kind: 'date', valueType: 'string' },
  { key: 'nav.items', label: '主导航标签', hint: '7 个主导航项的中文显示名，每项 1–10 个字符；路径由代码固定。', kind: 'nav', valueType: 'json' },
]

export const SITE_CONFIG_FIELD_KEYS: SiteConfigFieldKey[] = SITE_CONFIG_FIELDS.map((f) => f.key)

export const SITE_CONFIG_NAV_KEYS = PRIMARY_NAV_KEYS

export function defaultNavLabel(key: string): string {
  return DEFAULT_NAV_ITEMS.find((item) => item.key === key)?.label ?? key
}
