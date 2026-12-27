import { getDb } from '../../../../../utils/db'
import { requireUser } from '../../../../../utils/auth'
import { forbidden, notFound, parseIdParam } from '../../../../../utils/api'
import { deletePostComment } from '~/queries/posts'
import { cleanupContentAttachments } from '../../../../../utils/attachment-cleanup'

// POST /api/posts/:id/comments/:commentId/delete —— 删除评论（评论作者本人或管理员）
// 阶段 8：软删前级联清理评论正文附件标记对应的附件与对象存储（清理失败不阻断删除）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  parseIdParam(event, 'id')
  const commentId = parseIdParam(event, 'commentId')
  const db = getDb(event)
  const result = await deletePostComment(db, commentId, user.id, user.role === 'admin' || user.role === 'owner', {
    beforeDelete: async (target) => {
      await cleanupContentAttachments(event, db, target.content, { ownerId: target.ownerId })
    },
  })
  if (result === 'not_found') notFound('评论不存在')
  if (result === 'forbidden') forbidden('无权删除该评论')
  return { data: { ok: true } }
})
