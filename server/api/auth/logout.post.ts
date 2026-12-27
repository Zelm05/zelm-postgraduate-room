import { getCookie } from 'h3'
import { getDb } from '../../utils/db'
import { clearSessionCookie, deleteSessionByToken, SESSION_COOKIE } from '../../utils/auth'

// POST /api/auth/logout：删库中会话（按 token 哈希）+ 清 cookie；未登录时也返回成功（幂等）
export default defineEventHandler(async (event) => {
  const token = getCookie(event, SESSION_COOKIE)
  if (token) {
    const db = getDb(event)
    await deleteSessionByToken(db, token)
  }
  clearSessionCookie(event)
  return { data: { ok: true } }
})
