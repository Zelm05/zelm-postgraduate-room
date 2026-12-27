import type { H3Event } from 'h3'
import type { D1DatabaseLike } from '~/types/content'
import { parseContentAttachments } from '~/utils/attachments'
import { deleteObject, publicObjectPrefix } from './supabaseStorage'

// 阶段 8（m15535）：内容/评论删除时级联清理附件与对象存储。
// 正文末尾的附件标记（utils/attachments.ts parseContentAttachments）给出附件 URL；
// 反解为 storage_path 后按 attachments.storage_path 命中行（可选 owner_id 归属校验），
// 逐条 deleteObject（失败仅 warn，不阻断主删除），成功删除对象的行再 DELETE attachments。
// 不改 attachments 表结构，不改正文格式；任何清理异常都吞掉，保证主删除照常完成。

export interface AttachmentCleanupOptions {
  /** 只清理归属该作者的附件（内容作者本人）；不传则不限归属（仅内部/测试使用） */
  ownerId?: number
  /** 正文之外的关联 URL（资料 url、作品 cover 等） */
  extraUrls?: string[]
  /** 结构化日志出口（默认 console.warn(JSON.stringify(entry))），测试可注入 */
  warn?: (entry: Record<string, unknown>) => void
}

export interface AttachmentCleanupResult {
  removed: number
  failed: number
}

interface AttachmentRow {
  id: number
  owner_id: number
  storage_path: string
}

function defaultWarn(entry: Record<string, unknown>): void {
  console.warn(JSON.stringify(entry))
}

/** 提取正文附件标记 URL（去重）+ 额外关联 URL（去重、去空白） */
export function extractAttachmentUrls(content: string, extraUrls: string[] = []): string[] {
  const markers = parseContentAttachments(typeof content === 'string' ? content : '').attachments.map((a) => a.url)
  const all = [...markers, ...extraUrls]
  return Array.from(new Set(all.map((u) => (typeof u === 'string' ? u.trim() : '')).filter(Boolean)))
}

/** URL → storage_path：支持公共读 URL 反解（前缀匹配）与直接给出的相对存储路径（userId/uuid.ext） */
export function storagePathFromUrl(url: string, publicPrefix: string): string | null {
  let path = ''
  if (/^https?:\/\//i.test(url)) {
    if (!publicPrefix || !url.startsWith(publicPrefix)) return null
    path = url.slice(publicPrefix.length)
  } else {
    path = url
  }
  path = path.split('?')[0]!.split('#')[0]!
  if (!path || path.startsWith('/')) return null
  try {
    path = decodeURIComponent(path)
  } catch {
    return null
  }
  if (path.includes('..') || !/^[A-Za-z0-9._\-/]+$/.test(path)) return null
  return path
}

export function extractAttachmentPaths(content: string, extraUrls: string[], publicPrefix: string): string[] {
  const paths = extractAttachmentUrls(content, extraUrls)
    .map((url) => storagePathFromUrl(url, publicPrefix))
    .filter((p): p is string => !!p)
  return Array.from(new Set(paths))
}

export async function cleanupContentAttachments(
  event: H3Event,
  db: D1DatabaseLike,
  content: string,
  options: AttachmentCleanupOptions = {},
): Promise<AttachmentCleanupResult> {
  const warn = options.warn ?? defaultWarn
  try {
    let prefix = ''
    try {
      prefix = publicObjectPrefix(event)
    } catch {
      prefix = ''
    }
    const paths = extractAttachmentPaths(content, options.extraUrls ?? [], prefix)
    if (!paths.length) return { removed: 0, failed: 0 }

    let selectSql = 'SELECT id, owner_id, storage_path FROM attachments WHERE storage_path IN (' + paths.map(() => '?').join(', ') + ')'
    const selectBinds: unknown[] = [...paths]
    if (options.ownerId != null) {
      selectSql += ' AND owner_id = ?'
      selectBinds.push(options.ownerId)
    }
    const { results } = await db.prepare(selectSql).bind(...selectBinds).all<AttachmentRow>()

    const removedIds: number[] = []
    let failed = 0
    for (const row of results) {
      try {
        await deleteObject(event, row.storage_path)
        removedIds.push(row.id)
      } catch (error) {
        failed++
        warn({
          level: 'warn',
          event: 'attachment_object_delete_failed',
          attachmentId: row.id,
          storagePath: row.storage_path,
          reason: (error as { message?: string } | null)?.message || 'unknown',
        })
      }
    }

    if (removedIds.length) {
      let deleteSql = 'DELETE FROM attachments WHERE id IN (' + removedIds.map(() => '?').join(', ') + ')'
      const deleteBinds: unknown[] = [...removedIds]
      if (options.ownerId != null) {
        deleteSql += ' AND owner_id = ?'
        deleteBinds.push(options.ownerId)
      }
      await db.prepare(deleteSql).bind(...deleteBinds).run()
    }
    return { removed: removedIds.length, failed }
  } catch (error) {
    warn({
      level: 'warn',
      event: 'attachment_cleanup_failed',
      reason: (error as { message?: string } | null)?.message || 'unknown',
    })
    return { removed: 0, failed: 1 }
  }
}
