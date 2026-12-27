import { createError, getQuery, getRouterParam, type H3Event } from 'h3'

// v2 R5 业务 API 通用工具：统一错误语义（400 参数 / 403 无权 / 404 不存在 / 409 冲突）与参数解析

export function badRequest(message: string): never {
  throw createError({ statusCode: 400, statusMessage: 'Bad Request', message })
}

export function forbidden(message = '无权操作'): never {
  throw createError({ statusCode: 403, statusMessage: 'Forbidden', message })
}

export function notFound(message = '内容不存在'): never {
  throw createError({ statusCode: 404, statusMessage: 'Not Found', message })
}

export function conflict(message: string): never {
  throw createError({ statusCode: 409, statusMessage: 'Conflict', message })
}

// 路由参数 :id 必须是正整数
export function parseIdParam(event: H3Event, name = 'id'): number {
  const raw = getRouterParam(event, name) ?? ''
  if (!/^\d+$/.test(raw)) badRequest('参数不合法')
  const n = Number(raw)
  if (!Number.isSafeInteger(n) || n < 1) badRequest('参数不合法')
  return n
}

function firstQueryValue(event: H3Event, key: string): string {
  const raw = getQuery(event)[key]
  if (typeof raw === 'string') return raw
  if (Array.isArray(raw) && typeof raw[0] === 'string') return raw[0]
  return ''
}

export function queryString(event: H3Event, key: string): string {
  return firstQueryValue(event, key).trim()
}

export function queryInt(event: H3Event, key: string, fallback: number, min: number, max: number): number {
  const raw = firstQueryValue(event, key).trim()
  if (raw === '') return fallback
  if (!/^\d+$/.test(raw)) badRequest(key + ' 必须为整数')
  const n = Number(raw)
  if (!Number.isSafeInteger(n) || n < min || n > max) badRequest(key + ' 超出范围')
  return n
}

export function requireText(value: unknown, label: string, min: number, max: number): string {
  if (typeof value !== 'string') badRequest(label + '不能为空')
  const text = value.trim()
  const length = Array.from(text).length
  if (length < min || length > max) badRequest(label + '需为 ' + min + '–' + max + ' 个字符')
  return text
}

export function optionalText(value: unknown, label: string, max: number): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') badRequest(label + '格式不正确')
  const text = value.trim()
  if (Array.from(text).length > max) badRequest(label + '不能超过 ' + max + ' 个字符')
  return text
}

export function toSqlDateTime(date: Date): string {
  return date.toISOString().slice(0, 19).replace('T', ' ')
}

export function nowSql(): string {
  return toSqlDateTime(new Date())
}

const DATE_TIME_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?)?$/

// 解析胶囊开启时间：支持 ISO（带 Z/偏移）与 'YYYY-MM-DD[ HH:MM[:SS]]'（按 UTC 解释），返回 UTC Date
export function parseOpenAt(value: unknown): Date {
  if (typeof value !== 'string') badRequest('开启时间格式不正确')
  const raw = value.trim()
  if (!raw) badRequest('开启时间不能为空')
  if (raw.includes('T') && /(Z|[+-]\d{2}:?\d{2})$/i.test(raw)) {
    const d = new Date(raw)
    if (Number.isFinite(d.getTime())) return d
    badRequest('开启时间格式不正确')
  }
  const m = DATE_TIME_RE.exec(raw)
  if (!m) badRequest('开启时间格式不正确')
  const y = Number(m[1])
  const mo = Number(m[2])
  const da = Number(m[3])
  const h = Number(m[4] ?? 0)
  const mi = Number(m[5] ?? 0)
  const se = Number(m[6] ?? 0)
  const d = new Date(Date.UTC(y, mo - 1, da, h, mi, se))
  if (
    d.getUTCFullYear() !== y || d.getUTCMonth() !== mo - 1 || d.getUTCDate() !== da
    || d.getUTCHours() !== h || d.getUTCMinutes() !== mi || d.getUTCSeconds() !== se
  ) {
    badRequest('开启时间格式不正确')
  }
  return d
}
