import { getResources } from '../../../queries'
import { getDb } from '../../utils/db'
import { getCurrentUser } from '../../utils/auth'
import { badRequest, queryString } from '../../utils/api'

// GET /api/resources —— 可见性同 D-037；?scope=mine 仅自己（未登录 401）；?authorId 某用户公开；?subject 科目筛选
export default defineEventHandler(async (event) => {
  const db = getDb(event)
  const user = await getCurrentUser(event)
  const viewerId = user?.id ?? null
  const scope = queryString(event, 'scope')
  if (scope === 'mine' && !viewerId) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: '请先登录' })
  }
  let authorId: number | null = null
  const rawAuthor = queryString(event, 'authorId')
  if (rawAuthor) {
    if (!/^\d+$/.test(rawAuthor)) badRequest('authorId 不合法')
    authorId = Number(rawAuthor)
    if (!Number.isSafeInteger(authorId) || authorId < 1) badRequest('authorId 不合法')
  }
  const subject = queryString(event, 'subject')
  return getResources(db, subject || null, viewerId, { scope: scope === 'mine' ? 'mine' : 'public', authorId })
})
