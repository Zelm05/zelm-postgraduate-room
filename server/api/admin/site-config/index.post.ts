import { getDb } from '../../../utils/db'
import { requireOwner, readJsonBody } from '../../../utils/auth'
import { badRequest } from '../../../utils/api'
import { getSiteConfig } from '~/queries/site-config'
import { upsertSiteConfigEntries, type SiteConfigEntry } from '~/queries/admin'
import { SITE_CONFIG_FIELDS, SITE_CONFIG_NAV_KEYS, defaultNavLabel } from '~/constants/admin'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function text(value: unknown, label: string, min: number, max: number): string {
  if (typeof value !== 'string') badRequest(label + '格式不正确')
  const v = value.trim()
  const len = Array.from(v).length
  if (len < min || len > max) badRequest(label + (min > 0 ? '需为 ' + min + '–' + max + ' 个字符' : '不能超过 ' + max + ' 个字符'))
  return v
}

function lines(value: unknown, label: string): string[] {
  const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/\r?\n/) : null
  if (!raw) badRequest(label + '格式不正确')
  const out: string[] = []
  for (const item of raw) {
    if (typeof item !== 'string') badRequest(label + '格式不正确')
    const v = item.trim()
    if (!v) continue
    if (Array.from(v).length > 60) badRequest(label + '每条不能超过 60 个字符')
    if (!out.includes(v)) out.push(v)
  }
  if (out.length < 1 || out.length > 20) badRequest(label + '需为 1–20 条')
  return out
}

function navItems(value: unknown): Array<{ key: string; label: string }> {
  let raw: unknown = value
  if (typeof value === 'string') {
    try { raw = JSON.parse(value) } catch { badRequest('主导航标签格式不正确') }
  }
  const map = new Map<string, unknown>()
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (!entry || typeof entry !== 'object') badRequest('主导航标签格式不正确')
      const e = entry as { key?: unknown; label?: unknown }
      if (typeof e.key !== 'string') badRequest('主导航标签格式不正确')
      map.set(e.key, e.label)
    }
  } else if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) map.set(k, v)
  } else {
    badRequest('主导航标签格式不正确')
  }
  for (const k of map.keys()) {
    if (!(SITE_CONFIG_NAV_KEYS as readonly string[]).includes(k)) badRequest('主导航标签包含未知导航项：' + k)
  }
  return SITE_CONFIG_NAV_KEYS.map((key) => {
    const label = map.has(key) ? map.get(key) : defaultNavLabel(key)
    if (typeof label !== 'string') badRequest('主导航标签格式不正确')
    const v = label.trim() || defaultNavLabel(key)
    if (Array.from(v).length > 10) badRequest('主导航标签每项不能超过 10 个字符')
    return { key, label: v }
  })
}

// POST /api/admin/site-config —— 保存站点配置（仅站长；只更新白名单键，禁止任意 key）
export default defineEventHandler(async (event) => {
  await requireOwner(event)
  const body = await readJsonBody(event)
  const config = body.config
  if (!config || typeof config !== 'object' || Array.isArray(config)) badRequest('config 必须为对象')

  const allowed = new Set(SITE_CONFIG_FIELDS.map((f) => f.key))
  const incoming = config as Record<string, unknown>
  for (const key of Object.keys(incoming)) {
    if (!allowed.has(key as never)) badRequest('不支持的配置项：' + key)
  }

  const entries: SiteConfigEntry[] = []
  for (const field of SITE_CONFIG_FIELDS) {
    if (!(field.key in incoming)) continue
    const value = incoming[field.key]
    if (field.key === 'home.hero.slogans') {
      entries.push({ key: field.key, value: JSON.stringify(lines(value, field.label)), valueType: 'json' })
    } else if (field.key === 'nav.items') {
      entries.push({ key: field.key, value: JSON.stringify(navItems(value)), valueType: 'json' })
    } else if (field.key === 'home.countdown.date') {
      const v = text(value ?? '', field.label, 0, 10)
      if (v && !DATE_RE.test(v)) badRequest('倒计时日期需为 YYYY-MM-DD')
      if (v) {
        const [y, m, d] = v.split('-').map(Number)
        const probe = new Date(Date.UTC(y, m - 1, d))
        if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) badRequest('倒计时日期不是有效日期')
      }
      entries.push({ key: field.key, value: v, valueType: 'string' })
    } else {
      const min = field.min ?? 0
      const max = field.max ?? 200
      const v = text(value ?? '', field.label, min, max)
      entries.push({ key: field.key, value: v, valueType: 'string' })
    }
  }

  if (!entries.length) badRequest('没有可保存的配置项')
  const db = getDb(event)
  await upsertSiteConfigEntries(db, entries)
  const next = await getSiteConfig(db)
  return { data: { config: next, updated: entries.length } }
})
