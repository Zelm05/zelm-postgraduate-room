import { createError } from 'h3'
import { getDb } from '../../utils/db'
import {
  createSession,
  readJsonBody,
  toPublicUser,
  verifyPassword,
  type UserRow,
} from '../../utils/auth'

// POST /api/auth/login（v8）：昵称 + 密码登录 → 写会话并下发 cookie
// 失败统一「昵称或密码不正确」，不暴露账号是否存在
export default defineEventHandler(async (event) => {
  const body = await readJsonBody(event)
  const nickname = typeof body.nickname === 'string' ? body.nickname.trim() : ''
  const password = typeof body.password === 'string' ? body.password : ''

  if (!nickname || !password) {
    throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: '请填写昵称和密码' })
  }

  const db = getDb(event)
  const row = await db.prepare('SELECT * FROM users WHERE nickname = ? LIMIT 1').bind(nickname).first<UserRow>()
  if (!row) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: '昵称或密码不正确' })
  }

  const ok = await verifyPassword(password, row.password_salt, row.password_hash, row.password_iter || 100000)
  if (!ok) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: '昵称或密码不正确' })
  }
  if (row.status !== 'active') {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: '账号已被停用，如有疑问请联系管理员' })
  }

  const now = new Date().toISOString()
  await db.prepare('UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?').bind(now, now, row.id).run()
  await createSession(event, db, row.id)

  return { data: { user: toPublicUser({ ...row, last_login_at: now }) } }
})
