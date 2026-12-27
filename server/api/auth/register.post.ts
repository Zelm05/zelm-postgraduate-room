import { createError } from 'h3'
import { getDb } from '../../utils/db'
import {
  createSession,
  generateSalt,
  hashPassword,
  isValidNickname,
  isValidPassword,
  PBKDF2_ITERATIONS,
  readJsonBody,
  REGISTER_DEFAULTS,
  toPublicUser,
  type UserRow,
} from '../../utils/auth'
import { DEFAULT_AVATAR, isPresetAvatar } from '../../utils/avatarPresets'

// POST /api/auth/register（v8）：昵称 + 密码 + 确认密码 → 建号并直接登录
// 登录标识为昵称（唯一）；email 列保留但注册时写入不可投递的占位值（placeholder.local）（v8 起不再提供改邮箱入口）
// role/status 永远由服务端写 user/active，忽略请求体里的任何 role/status 字段
export default defineEventHandler(async (event) => {
  const body = await readJsonBody(event)
  const nickname = typeof body.nickname === 'string' ? body.nickname.trim() : ''
  const password = body.password
  const confirmPassword = typeof body.confirm_password === 'string' ? body.confirm_password : ''

  if (!isValidNickname(nickname)) {
    throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: '昵称需为 1–20 个字符' })
  }
  if (!isValidPassword(password)) {
    throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: '密码至少 8 位，且同时包含字母与数字' })
  }
  if (!confirmPassword) {
    throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: '请再次输入密码' })
  }
  if (confirmPassword !== password) {
    throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: '两次输入的密码不一致' })
  }

  // v9 D-047：头像只接受八选预设路径（缺省第 1 个；非法值 422）
  const rawAvatar = body.avatar_url
  let avatarUrl: string = DEFAULT_AVATAR
  if (rawAvatar !== undefined && rawAvatar !== null && rawAvatar !== '') {
    if (!isPresetAvatar(rawAvatar)) {
      throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: '头像需从八个预设中选择' })
    }
    avatarUrl = rawAvatar
  }

  const db = getDb(event)

  const existing = await db.prepare('SELECT id FROM users WHERE nickname = ? LIMIT 1').bind(nickname).first<{ id: number }>()
  if (existing) {
    throw createError({ statusCode: 409, statusMessage: 'Conflict', message: '该昵称已被注册' })
  }

  const email = 'u-' + crypto.randomUUID() + '@placeholder.local'
  const salt = generateSalt()
  const passwordHash = await hashPassword(password as string, salt, PBKDF2_ITERATIONS)
  const now = new Date().toISOString()

  let created: { id: number } | null = null
  try {
    created = await db
      .prepare(
        `INSERT INTO users (email, password_hash, password_salt, password_iter, nickname, avatar_url, role, status, created_at, updated_at, last_login_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      )
      .bind(email, passwordHash, salt, PBKDF2_ITERATIONS, nickname, avatarUrl, REGISTER_DEFAULTS.role, REGISTER_DEFAULTS.status, now, now, now)
      .first<{ id: number }>()
  } catch (err) {
    const message = err instanceof Error ? err.message : ''
    if (/UNIQUE/i.test(message)) {
      throw createError({ statusCode: 409, statusMessage: 'Conflict', message: '该昵称已被注册' })
    }
    throw err
  }
  if (!created?.id) {
    throw createError({ statusCode: 500, statusMessage: 'Internal Server Error', message: '创建账号失败' })
  }

  // v4 部署轮（D-042）：新用户默认与站长（id=1）互为好友；站长自己注册时跳过，失败不影响注册主流程
  if (created.id !== 1) {
    try {
      await db
        .prepare('INSERT OR IGNORE INTO friendships (user_a_id, user_b_id, created_at) VALUES (?, ?, ?)')
        .bind(1, created.id, now)
        .run()
    } catch {
      // 好友关系写入失败不回滚注册
    }
  }

  await createSession(event, db, created.id)

  const row = await db.prepare('SELECT * FROM users WHERE id = ?').bind(created.id).first<UserRow>()
  if (!row) {
    throw createError({ statusCode: 500, statusMessage: 'Internal Server Error', message: '创建账号失败' })
  }

  return { data: { user: toPublicUser(row) } }
})