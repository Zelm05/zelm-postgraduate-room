import { badRequest } from './api'
import { SUBJECT_CODES, type SubjectCode, type WeatherCode } from '~/types/content'

// v3 V2（D-037）：三类内容写接口共用的服务端校验

export const WEATHER_CODES: WeatherCode[] = ['sunny', 'cloudy', 'overcast', 'rain', 'windy']

export function parseWeather(value: unknown): WeatherCode {
  if (typeof value !== 'string' || !(WEATHER_CODES as string[]).includes(value)) badRequest('天气不合法')
  return value as WeatherCode
}

export function parseSubject(value: unknown): SubjectCode {
  if (typeof value !== 'string' || !(SUBJECT_CODES as string[]).includes(value)) badRequest('科目不合法')
  return value as SubjectCode
}

// YYYY-MM-DD 且是真实日历日
export function parseDateOnly(value: unknown, label = '日期'): string {
  if (typeof value !== 'string') badRequest(label + '格式不正确')
  const raw = value.trim()
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw)
  if (!m) badRequest(label + '格式不正确')
  const y = Number(m[1]); const mo = Number(m[2]); const d = Number(m[3])
  const dt = new Date(Date.UTC(y, mo - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) badRequest(label + '格式不正确')
  return raw
}

// 0/1 标志位：缺省时取 fallback
export function parseFlag(value: unknown, label: string, fallback: 0 | 1): 0 | 1 {
  if (value === undefined || value === null) return fallback
  if (value === 0 || value === 1) return value
  if (value === '0' || value === '1') return Number(value) as 0 | 1
  if (typeof value === 'boolean') return value ? 1 : 0
  badRequest(label + '只能为 0 或 1')
}

// http(s) 外链或站内本地相对路径（不允许 .. 与协议相对 //）
export function isSafeContentUrl(value: string): boolean {
  if (!value) return false
  if (/^https?:\/\/[^\s]+$/i.test(value)) return true
  if (/^[a-zA-Z0-9._\-/]+$/.test(value) && !value.startsWith('/') && !value.includes('..')) return true
  return false
}

export function parseTagsArray(value: unknown, max = 8, tagMax = 20): string[] {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) badRequest('标签需为字符串数组')
  const raw: unknown[] = value
  const tags: string[] = []
  for (const item of raw) {
    if (typeof item !== 'string') badRequest('标签格式不正确')
    const t = item.trim()
    if (!t) continue
    if (Array.from(t).length > tagMax) badRequest('单个标签不能超过 ' + tagMax + ' 个字符')
    if (!tags.includes(t)) tags.push(t)
  }
  if (tags.length > max) badRequest('标签最多 ' + max + ' 个')
  return tags
}
