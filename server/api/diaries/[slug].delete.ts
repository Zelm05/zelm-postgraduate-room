import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { forbidden, notFound } from '../../utils/api'
import { deleteDiary } from '~/queries/diaries'
import { cleanupContentAttachments } from '../../utils/attachment-cleanup'

// DELETE /api/diaries/:slug —— 作者本人物理删除（未登录 401；非作者 403；不存在 404）
// 阶段 8：删除前级联清理正文附件标记对应的附件与对象存储（清理失败不阻断删除）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const slug = getRouterParam(event, 'slug')
  if (!slug) notFound('日记不存在')
  const db = getDb(event)
  const result = await deleteDiary(db, slug, user.id, {
    beforeDelete: async (target) => {
      await cleanupContentAttachments(event, db, target.content, { ownerId: target.userId })
    },
  })
  if (result.status === 'not_found') notFound('日记不存在')
  if (result.status === 'forbidden') forbidden('只能删除自己的日记')
  return { data: { ok: true, id: result.data.id } }
})
