import { createError, getRequestHeader, readMultipartFormData } from 'h3'
import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { badRequest, notFound, forbidden, parseIdParam, nowSql } from '../../utils/api'
import { assertStorageConfigured, putObject, storagePublicUrl } from '../../utils/supabaseStorage'
import { ATTACHMENT_MAX_BYTES, ATTACHMENT_MIME_EXT, extensionOf, normalizeMime, magicMatches, parseKind } from '../../utils/attachmentRules'

// POST /api/attachments —— 上传附件到 Supabase Storage（v6 D-044，multipart：file + kind）
// 登录；≤5MB；MIME 白名单 + 魔数抽检；路径 userId/随机UUID.扩展名；未配置存储 503。
const MAX_BODY_BYTES = ATTACHMENT_MAX_BYTES + 64 * 1024

function tooLarge(): never {
  throw createError({ statusCode: 413, statusMessage: 'Payload Too Large', message: '文件不能超过 5MB' })
}

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertStorageConfigured(event)

  const declared = Number(getRequestHeader(event, 'content-length') || '')
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) tooLarge()

  const parts = await readMultipartFormData(event).catch(() => null)
  if (!parts || !parts.length) badRequest('请求体需为 multipart/form-data')

  let filePart: { data: Buffer; filename?: string; type?: string } | null = null
  let kindRaw: string | undefined
  for (const part of parts) {
    if (part.name === 'file' && part.filename) filePart = part
    else if (part.name === 'kind') kindRaw = part.data.toString('utf8').trim()
  }
  if (!filePart) badRequest('缺少文件字段 file')
  const kind = parseKind(kindRaw)

  const bytes = filePart.data
  if (!bytes || bytes.length === 0) badRequest('文件内容为空')
  if (bytes.length > ATTACHMENT_MAX_BYTES) tooLarge()

  const originalName = (filePart.filename || '').replace(/[\\/\u0000-\u001f]/g, '_').slice(0, 120)
  const ext = extensionOf(originalName)
  if (ext === 'jpeg') { /* 归一化到 jpg 由下面 MIME 决定 */ }
  const mime = normalizeMime(filePart.type || '', ext === 'jpeg' ? 'jpg' : ext)
  if (!ATTACHMENT_MIME_EXT[mime]) badRequest('不支持的文件格式')
  if (!magicMatches(mime, new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength))) {
    badRequest('文件内容与格式不符')
  }

  const canonicalExt = ATTACHMENT_MIME_EXT[mime]!
  const path = user.id + '/' + crypto.randomUUID() + '.' + canonicalExt
  await putObject(event, path, bytes, mime)

  const db = getDb(event)
  const inserted = await db
    .prepare('INSERT INTO attachments (owner_id, kind, mime, size_bytes, storage_path, original_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(user.id, kind, mime, bytes.length, path, originalName, nowSql())
    .first<{ id: number }>()

  return {
    data: {
      id: inserted!.id,
      kind,
      mime,
      size_bytes: bytes.length,
      original_name: originalName,
      url: storagePublicUrl(event, path),
    },
  }
})
