import { DEFAULT_SITE_CONFIG } from '~/constants/site-config'
import type { D1DatabaseLike, SiteConfig, SubjectOption, WeatherOption } from '~/types/content'

interface Row {
  config_key: string
  config_value: string
  value_type: string
}

function decode(row: Row): unknown {
  if (row.value_type === 'json') {
    try { return JSON.parse(row.config_value) } catch { return undefined }
  }
  if (row.value_type === 'number') {
    const n = Number(row.config_value)
    return Number.isFinite(n) ? n : undefined
  }
  if (row.value_type === 'boolean') return row.config_value === 'true' || row.config_value === '1'
  return row.config_value
}

// 只读整表（不含 note）；缺失或类型不符的键走代码默认值
export async function getSiteConfig(db: D1DatabaseLike): Promise<SiteConfig> {
  const { results } = await db
    .prepare('SELECT config_key, config_value, value_type FROM site_config')
    .all<Row>()

  const values = new Map<string, unknown>()
  for (const row of results) values.set(row.config_key, decode(row))

  const str = (key: keyof SiteConfig): string => {
    const v = values.get(key)
    return typeof v === 'string' ? v : (DEFAULT_SITE_CONFIG[key] as string)
  }
  const arr = <T>(key: keyof SiteConfig, fallback: T[]): T[] => {
    const v = values.get(key)
    return Array.isArray(v) ? (v as T[]) : fallback
  }

  const nav = arr<{ key: string; label: string; to?: string }>('nav.items', DEFAULT_SITE_CONFIG['nav.items'])
    .filter((e) => e && typeof e === 'object' && typeof e.key === 'string' && typeof e.label === 'string' && e.label.trim())
    .map((e) => (typeof e.to === 'string' ? { key: e.key, label: e.label, to: e.to } : { key: e.key, label: e.label }))

  const subjects = arr<SubjectOption>('resources.subjects', DEFAULT_SITE_CONFIG['resources.subjects'])
    .filter((s) => s && typeof s.value === 'string' && typeof s.label === 'string')
    .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))

  const weather = arr<WeatherOption>('weather', DEFAULT_SITE_CONFIG.weather)
    .filter((m) => m && typeof m.value === 'string' && typeof m.label === 'string')

  // 首页随机 slogan 候选：字符串数组，去重（保持原顺序）
  const slogans = [...new Set(
    arr<unknown>('home.hero.slogans', DEFAULT_SITE_CONFIG['home.hero.slogans'])
      .filter((s): s is string => typeof s === 'string' && !!s.trim()),
  )]

  return {
    'site.title': str('site.title'),
    'site.slogan': str('site.slogan'),
    'site.description': str('site.description'),
    'nav.items': nav.length ? nav : DEFAULT_SITE_CONFIG['nav.items'],
    'home.hero.subtitle': str('home.hero.subtitle'),
    'home.hero.note': str('home.hero.note'),
    'home.hero.slogans': slogans.length ? slogans : DEFAULT_SITE_CONFIG['home.hero.slogans'],
    'resources.subjects': subjects.length ? subjects : DEFAULT_SITE_CONFIG['resources.subjects'],
    'weather': weather.length ? weather : DEFAULT_SITE_CONFIG.weather,
    'home.countdown.date': str('home.countdown.date'),
  }
}
