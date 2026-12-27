import { createError } from 'h3'
import { badRequest, requireText } from './api'

// v6 D-044 快捷网页入参校验：标题 1–30 字；URL 仅 http:// 或 https://；sort_order 0–9999
export function parseShortcutInput(body: Record<string, unknown>): { title: string; url: string; sortOrder: number } {
  const title = requireText(body.title, '标题', 1, 30)
  const rawUrl = typeof body.url === 'string' ? body.url.trim() : ''
  if (!/^https?:\/\/\S+$/i.test(rawUrl)) badRequest('链接需以 http:// 或 https:// 开头')
  if (rawUrl.length > 500) badRequest('链接不能超过 500 个字符')
  let sortOrder = 0
  if (body.sort_order !== undefined && body.sort_order !== null && body.sort_order !== '') {
    if (typeof body.sort_order !== 'number' || !Number.isInteger(body.sort_order) || body.sort_order < 0 || body.sort_order > 9999) {
      throw createError({ statusCode: 400, statusMessage: 'Bad Request', message: '排序需为 0–9999 的整数' })
    }
    sortOrder = body.sort_order
  }
  return { title, url: rawUrl, sortOrder }
}
