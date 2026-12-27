import { getDiaries, getHomeDiaries } from '../../../queries'
import { getDb } from '../../utils/db'
import { getCurrentUser } from '../../utils/auth'
import { badRequest, queryString } from '../../utils/api'

// GET /api/diaries —— 可见性（D-037）：
//   无 scope（默认 public）：published = 1 AND is_public = 1；?limit=N 走首页公开精选（摘要 60 字）
//   ?scope=mine：仅当前登录用户自己的全部内容（含草稿/私有），未登录 401
//   ?authorId=<id>：某位用户的公开内容（名片页三区块）
export default defineEventHandler(async (event) => {
  const db = getDb(event)
  const q = getQuery(event)
  const raw = q.limit
  const user = await getCurrentUser(event)
  const viewerId = user?.id ?? null

  const scope = queryString(event, 'scope')
  if (scope === 'mine' && !viewerId) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: '请先登录' })
  }

  if (typeof raw === 'string' && raw !== '') {
    const n = Number.parseInt(raw, 10)
    if (!Number.isFinite(n) || n < 1) {
      throw createError({ statusCode: 400, statusMessage: 'Bad Request', message: 'limit must be a positive integer' })
    }
    return getHomeDiaries(db, n, viewerId)
  }

  let authorId: number | null = null
  const rawAuthor = queryString(event, 'authorId')
  if (rawAuthor) {
    if (!/^\d+$/.test(rawAuthor)) badRequest('authorId 不合法')
    authorId = Number(rawAuthor)
    if (!Number.isSafeInteger(authorId) || authorId < 1) badRequest('authorId 不合法')
  }

  return getDiaries(db, viewerId, { scope: scope === 'mine' ? 'mine' : 'public', authorId })
})
