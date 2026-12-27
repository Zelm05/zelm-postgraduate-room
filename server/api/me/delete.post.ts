import { setResponseHeader } from 'h3'
import { getDb } from '../../utils/db'
import { clearSessionCookie, requireUser } from '../../utils/auth'
import { deleteUserAccount } from '~/queries/account'
import { cleanupContentAttachments } from '../../utils/attachment-cleanup'

// POST /api/me/delete（阶段 10 m15996）—— 注销账号
// 逐条回收 diaries/resources/works/posts/comments 附件（cleanupContentAttachments）→ users.status='deleted' → 吊销该用户全部 sessions → 清 Cookie
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const db = getDb(event)
  const result = await deleteUserAccount(db, user.id, {
    cleanup: async (target) => {
      await cleanupContentAttachments(event, db, target.content, { ownerId: user.id, extraUrls: target.extraUrls })
    },
  })
  clearSessionCookie(event)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return { data: { ok: result.ok } }
})
