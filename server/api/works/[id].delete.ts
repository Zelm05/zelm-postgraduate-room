import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { forbidden, notFound, parseIdParam } from '../../utils/api'
import { deleteWork } from '~/queries/works'
import { cleanupContentAttachments } from '../../utils/attachment-cleanup'

// DELETE /api/works/:id —— 作者本人物理删除（未登录 401；非作者 403；不存在 404）
// 阶段 8：删除前级联清理 description 附件标记与 cover 指向的附件与对象存储（清理失败不阻断删除）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = parseIdParam(event)
  const db = getDb(event)
  const result = await deleteWork(db, id, user.id, {
    beforeDelete: async (target) => {
      await cleanupContentAttachments(event, db, target.description, {
        ownerId: target.userId,
        extraUrls: target.cover ? [target.cover] : [],
      })
    },
  })
  if (result.status === 'not_found') notFound('项目作品不存在')
  if (result.status === 'forbidden') forbidden('只能删除自己的项目作品')
  return { data: { ok: true, id: result.data.id } }
})
