import { getDb } from '../../../utils/db'
import { readJsonBody, requireUser } from '../../../utils/auth'
import { forbidden, notFound, parseIdParam, requireText } from '../../../utils/api'
import { sendMessage } from '~/queries/messages'

// POST /api/conversations/:id/messages —— 发消息（仅会话成员）{ body }
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = parseIdParam(event)
  const payload = await readJsonBody(event)
  const text = requireText(payload.body, '消息内容', 1, 2000)

  const result = await sendMessage(getDb(event), id, user.id, text)
  if (!result.ok) {
    if (result.reason === 'not_found') notFound('会话不存在')
    if (result.reason === 'blocked') forbidden('你们之间存在拉黑关系')
    forbidden('无权在该会话发消息')
  }
  setResponseStatus(event, 201)
  return { data: result.message }
})
