import { getDb } from '../../../../utils/db'
import { requireAdminOrOwner } from '../../../../utils/auth'
import { badRequest, notFound, parseIdParam } from '../../../../utils/api'
import { readJsonBody } from '../../../../utils/auth'
import { ADMIN_CONTENT_TYPES, deleteAdminContent, type AdminContentType } from '~/queries/admin'
import { cleanupContentAttachments } from '../../../../utils/attachment-cleanup'

// POST /api/admin/content/:id/delete —— 删除内容（站长 + 管理员；body.type 决定表）
// 阶段 8：软删前级联清理该内容（帖子/评论）正文附件对应的附件与对象存储（清理失败不阻断删除）
// 阶段 9：日记/资料/作品为物理删除，额外清理资料链接与作品封面
export default defineEventHandler(async (event) => {
  await requireAdminOrOwner(event)
  const id = parseIdParam(event)
  const body = await readJsonBody(event)
  const type = body.type
  if (typeof type !== 'string' || !(ADMIN_CONTENT_TYPES as readonly string[]).includes(type)) badRequest('type 不合法')

  const db = getDb(event)
  const result = await deleteAdminContent(db, type as AdminContentType, id, {
    beforeDelete: async (target) => {
      await cleanupContentAttachments(event, db, target.content, { ownerId: target.ownerId, extraUrls: target.extraUrls ?? [] })
    },
  })
  if (result === 'not_found') notFound('内容不存在')
  return { data: { ok: true, id, type } }
})
