import { getDb } from '../../../utils/db'
import { requireUser } from '../../../utils/auth'
import { forbidden, notFound, parseIdParam, queryInt } from '../../../utils/api'
import { isConversationMember, listMessages, markConversationRead } from '~/queries/messages'

// GET /api/conversations/:id/messages?after=<lastMessageId> —— 增量拉消息（仅会话成员）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = parseIdParam(event)
  const after = queryInt(event, 'after', 0, 0, Number.MAX_SAFE_INTEGER)
  const db = getDb(event)
  const result = await listMessages(db, id, user.id, after)
  if (!result) {
    const exists = await db.prepare('SELECT id FROM conversations WHERE id = ?').bind(id).first<{ id: number }>()
    if (!exists) notFound('会话不存在')
    forbidden('无权查看该会话')
  }
  const lastId = result.items.length ? result.items[result.items.length - 1]!.id : 0
  if (lastId > 0) await markConversationRead(db, id, user.id, lastId)
  return { data: result }
})
