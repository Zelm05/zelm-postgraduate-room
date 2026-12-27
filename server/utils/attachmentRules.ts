import { createError } from 'h3'

// v6 D-044 附件校验规则：MIME 白名单 + 扩展名映射 + 文件头魔数抽检（服务端权威校验；客户端压缩规则见 composables/useAttachmentUpload.ts）
export const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024

export const ATTACHMENT_MIME_EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'text/plain': 'txt',
  'text/markdown': 'md',
  'text/csv': 'csv',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/zip': 'zip',
}

// 浏览器对部分类型给出的别名 MIME 归一化（按扩展名兜底）
const EXT_MIME: Record<string, string> = {
  pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
  txt: 'text/plain', md: 'text/markdown', csv: 'text/csv', doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', zip: 'application/zip',
}

export function extensionOf(name: string): string {
  const idx = name.lastIndexOf('.')
  if (idx < 0) return ''
  return name.slice(idx + 1).toLowerCase().replace(/[^a-z0-9]/g, '')
}

export function normalizeMime(mime: string, ext: string): string {
  const raw = (mime || '').split(';')[0]!.trim().toLowerCase()
  if (raw && ATTACHMENT_MIME_EXT[raw]) return raw
  if (raw === 'application/x-zip-compressed') return 'application/zip'
  if (raw === 'text/x-markdown') return 'text/markdown'
  return EXT_MIME[ext] || raw
}

function startsWith(bytes: Uint8Array, sig: number[]): boolean {
  if (bytes.length < sig.length) return false
  for (let i = 0; i < sig.length; i++) if (bytes[i] !== sig[i]) return false
  return true
}

function ascii(bytes: Uint8Array, offset: number, len: number): string {
  let out = ''
  for (let i = 0; i < len && offset + i < bytes.length; i++) out += String.fromCharCode(bytes[offset + i]!)
  return out
}

function isTextLike(bytes: Uint8Array): boolean {
  const n = Math.min(bytes.length, 4096)
  for (let i = 0; i < n; i++) {
    const b = bytes[i]!
    if (b === 0) return false
    if (b < 7 || (b > 13 && b < 32 && b !== 27)) return false
  }
  return true
}

// 魔数抽检：类型与内容不符时返回 false（txt/md/csv 只查是否像文本）
export function magicMatches(mime: string, bytes: Uint8Array): boolean {
  switch (mime) {
    case 'application/pdf': return ascii(bytes, 0, 5) === '%PDF-'
    case 'image/jpeg': return startsWith(bytes, [0xff, 0xd8, 0xff])
    case 'image/png': return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    case 'image/webp': return ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP'
    case 'image/gif': return ascii(bytes, 0, 6) === 'GIF87a' || ascii(bytes, 0, 6) === 'GIF89a'
    case 'application/zip':
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      return startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])
    case 'application/msword':
    case 'application/vnd.ms-excel':
    case 'application/vnd.ms-powerpoint':
      return startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])
    case 'text/plain':
    case 'text/markdown':
    case 'text/csv':
      return isTextLike(bytes)
    default: return false
  }
}

const ATTACHMENT_KINDS = ['avatar', 'diary', 'resource', 'work', 'post'] as const
export type AttachmentKind = (typeof ATTACHMENT_KINDS)[number]

export function parseKind(raw: unknown): AttachmentKind {
  if (typeof raw === 'string' && (ATTACHMENT_KINDS as readonly string[]).includes(raw)) return raw as AttachmentKind
  throw createError({ statusCode: 400, statusMessage: 'Bad Request', message: 'kind 不合法' })
}
