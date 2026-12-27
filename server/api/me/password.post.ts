import { createError, setResponseHeader } from 'h3'
import { getDb } from '../../utils/db'
import {
  clearSessionCookie,
  generateSalt,
  hashPassword,
  isValidPassword,
  PBKDF2_ITERATIONS,
  readJsonBody,
  requireUser,
  verifyPassword,
  type UserRow,
} from '../../utils/auth'

// POST /api/me/password（v3 V4 / D-039）：改密码 + 吊销全部会话（含当前）
// 校验顺序：旧密码 → 新密码强度 → 新旧不同 → 写新哈希 → DELETE sessions → 清 cookie
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readJsonBody(event)
  const currentPassword = typeof body.current_password === 'string' ? body.current_password : ''
  const newPassword = typeof body.new_password === 'string' ? body.new_password : ''

  const db = getDb(event)
  const row = await db.prepare('SELECT * FROM users WHERE id = ? LIMIT 1').bind(user.id).first<UserRow>()
  if (!row) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found', message: '用户不存在' })
  }

  const ok = await verifyPassword(currentPassword, row.password_salt, row.password_hash, row.password_iter || PBKDF2_ITERATIONS)
  if (!ok) {
    throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: '当前密码不正确' })
  }
  if (!isValidPassword(newPassword)) {
    throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: '密码至少 8 位，且同时包含字母与数字' })
  }
  if (newPassword === currentPassword) {
    throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: '新密码不能与当前密码相同' })
  }

  const salt = generateSalt()
  const hash = await hashPassword(newPassword, salt, PBKDF2_ITERATIONS)
  const now = new Date().toISOString()
  await db
    .prepare('UPDATE users SET password_hash = ?, password_salt = ?, password_iter = ?, updated_at = ? WHERE id = ?')
    .bind(hash, salt, PBKDF2_ITERATIONS, now, row.id)
    .run()
  await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(row.id).run()
  clearSessionCookie(event)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return { data: { ok: true } }
})
