import { createError, deleteCookie, getCookie, getRequestHeader, getRequestProtocol, readBody, setCookie, type H3Event } from 'h3'
import type { D1DatabaseLike, D1PreparedStatementLike } from '~/types/content'
import { getDb } from './db'
import { maybeCleanupExpired } from './cleanup'

// v2 认证底座（docs/DATABASE.md §4）：PBKDF2-SHA256 密码 + 会话 cookie + 角色守卫
// 密码学全部走运行时自带 Web Crypto，不引入第三方库；明文密码与明文令牌都不入库。

export const SESSION_COOKIE = 'zelm_session'
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30 // 30 天（秒）
export const PBKDF2_ITERATIONS = 100000
const SALT_BYTES = 16
const TOKEN_BYTES = 32
const LAST_SEEN_THROTTLE_MS = 60 * 1000

export type UserRole = 'owner' | 'admin' | 'user'
export type UserStatus = 'active' | 'banned' | 'deleted'

// 库中的 users 行（含敏感列，仅在服务端内部使用，绝不整行返回给客户端）
export interface UserRow {
  id: number
  email: string
  password_hash: string
  password_salt: string
  password_iter: number
  nickname: string
  avatar_url: string
  bio: string
  signature: string
  target_school: string
  target_major: string
  role: UserRole
  status: UserStatus
  created_at: string
  updated_at: string
  last_login_at: string | null
}

// 对外可见的用户字段（白名单投影，不含 password_hash / password_salt / password_iter）
export interface PublicUser {
  id: number
  email: string
  nickname: string
  avatar_url: string
  bio: string
  signature: string
  target_school: string
  target_major: string
  role: UserRole
  status: UserStatus
  created_at: string
  last_login_at: string | null
}

export function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    email: row.email,
    nickname: row.nickname,
    avatar_url: row.avatar_url,
    bio: row.bio,
    signature: row.signature,
    target_school: row.target_school,
    target_major: row.target_major,
    role: row.role,
    status: row.status,
    created_at: row.created_at,
    last_login_at: row.last_login_at,
  }
}

// ---- 二进制 / 编码工具 ----

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary)
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function toBase64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function toHex(bytes: Uint8Array): string {
  let out = ''
  for (const b of bytes) out += b.toString(16).padStart(2, '0')
  return out
}

export function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return bytes
}

// ---- 密码：PBKDF2-SHA256（100000 次，256 bit 派生值，base64 入库）----

async function derivePassword(password: string, salt: Uint8Array, iterations: number): Promise<string> {
  const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations, hash: 'SHA-256' },
    keyMaterial,
    256,
  )
  return toBase64(new Uint8Array(bits))
}

export function generateSalt(): string {
  return toBase64(randomBytes(SALT_BYTES))
}

export async function hashPassword(password: string, saltBase64: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  return derivePassword(password, fromBase64(saltBase64), iterations)
}

// 比对时用常量时间比较，避免长度/前缀时序差异
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export async function verifyPassword(password: string, saltBase64: string, expectedHash: string, iterations = PBKDF2_ITERATIONS): Promise<boolean> {
  const actual = await hashPassword(password, saltBase64, iterations)
  return timingSafeEqual(actual, expectedHash)
}

// ---- 会话：cookie 放 32 字节随机令牌（base64url），库中只存 SHA-256 hex ----

export function generateSessionToken(): string {
  return toBase64Url(randomBytes(TOKEN_BYTES))
}

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return toHex(new Uint8Array(digest))
}

// 是否为 HTTPS 请求（m14200 E1）：生产在 Cloudflare 之后先看代理头，再回落到 h3 的协议判定。
// 1) x-forwarded-proto 可能为逗号列表（"https, http"），取首段；
// 2) Cloudflare 的 cf-visitor 头为 JSON（{"scheme":"https"}），某些链路只带它；
// 3) 本地 http://127.0.0.1 开发不带代理头，getRequestProtocol 返回 http → secure=false，Cookie 正常回传。
export function isHttps(event: H3Event): boolean {
  const forwarded = getRequestHeader(event, 'x-forwarded-proto')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim().toLowerCase()
    if (first === 'https') return true
    if (first === 'http') return false
  }
  const visitor = getRequestHeader(event, 'cf-visitor')
  if (visitor) {
    try {
      const parsed = JSON.parse(visitor) as { scheme?: string }
      if (typeof parsed.scheme === 'string') return parsed.scheme.toLowerCase() === 'https'
    } catch {
      // 非法 cf-visitor 头忽略，继续回落
    }
  }
  return getRequestProtocol(event) === 'https'
}

// 会话 Cookie 属性（createSession 与 clearSessionCookie 共用同一组 httpOnly/secure/sameSite/path）
export function cookieOptions(event: H3Event) {
  return {
    httpOnly: true,
    // 生产 HTTPS 下带 Secure；本地 http://127.0.0.1 开发无法回传 Secure cookie，按请求协议判定
    secure: isHttps(event),
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_MAX_AGE,
  }
}

// 删除 Cookie 的属性与创建保持一致（httpOnly/secure/sameSite/path），仅 maxAge=0 立即失效
export function clearCookieOptions(event: H3Event) {
  const { maxAge: _maxAge, ...rest } = cookieOptions(event)
  return rest
}

// __Host- 前缀评估（m14200 E1）：启用条件 = Secure + Path=/ + 无 Domain；当前 zelm_session 已满足这些属性，
// 但切换前缀会让现有已登录用户（旧 cookie 名）立即掉线，需要旧名用户重新登录。本轮保持 zelm_session 不变，
// 迁移方案见 docs/SECRETS.md「Cookie 与本地存储」；后续若要切换：常量改为 '__Host-zelm_session'，
// 读 cookie 时兼容旧名并在响应里 deleteCookie 旧名（一次性清理），前端检测到 401 时弹登录框。

export async function createSession(event: H3Event, db: D1DatabaseLike, userId: number): Promise<{ token: string; expiresAt: string }> {
  const token = generateSessionToken()
  const tokenHash = await hashToken(token)
  const now = new Date()
  const expiresAt = new Date(now.getTime() + SESSION_MAX_AGE * 1000).toISOString()
  const ip = getRequestHeader(event, 'cf-connecting-ip') || getRequestHeader(event, 'x-forwarded-for') || ''
  const userAgent = (getRequestHeader(event, 'user-agent') || '').slice(0, 255)

  await db
    .prepare('INSERT INTO sessions (user_id, token_hash, expires_at, created_at, last_seen_at, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(userId, tokenHash, expiresAt, now.toISOString(), now.toISOString(), ip, userAgent)
    .run()

  setCookie(event, SESSION_COOKIE, token, cookieOptions(event))
  return { token, expiresAt }
}

export function clearSessionCookie(event: H3Event): void {
  deleteCookie(event, SESSION_COOKIE, clearCookieOptions(event))
}

export async function deleteSessionByToken(db: D1DatabaseLike, token: string): Promise<void> {
  const tokenHash = await hashToken(token)
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run()
}

// ---- 当前用户解析（带请求内缓存）----

interface AuthContext {
  user?: PublicUser | null
  authResolved?: boolean
}

export async function getCurrentUser(event: H3Event): Promise<PublicUser | null> {
  const ctx = event.context as AuthContext
  if (ctx.authResolved) return ctx.user ?? null

  ctx.authResolved = true
  ctx.user = null

  const token = getCookie(event, SESSION_COOKIE)
  if (!token) return null

  let db: D1DatabaseLike
  try {
    db = getDb(event)
  } catch {
    return null
  }

  const tokenHash = await hashToken(token)
  const nowIso = new Date().toISOString()
  const row = await db
    .prepare(
      `SELECT u.id, u.email, u.nickname, u.avatar_url, u.bio, u.signature, u.target_school, u.target_major,
              u.role, u.status, u.created_at, u.last_login_at, s.id AS session_id, s.expires_at, s.last_seen_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.status = 'active'
       LIMIT 1`,
    )
    .bind(tokenHash, nowIso)
    .first<UserRow & { session_id: number; expires_at: string; last_seen_at: string }>()

  if (!row) return null

  // last_seen_at 节流更新（> 60s 才写），避免每个请求都写库
  const lastSeenMs = Date.parse(row.last_seen_at.endsWith('Z') ? row.last_seen_at : row.last_seen_at.replace(' ', 'T') + 'Z')
  if (!Number.isFinite(lastSeenMs) || Date.now() - lastSeenMs > LAST_SEEN_THROTTLE_MS) {
    await db.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?').bind(new Date().toISOString(), row.session_id).run()
  }

  ctx.user = toPublicUser(row)

  // 阶段 3：惰性清理过期 sessions / rate_limits（5% 概率，失败吞掉）
  await maybeCleanupExpired(event, db)

  return ctx.user
}

// ---- 守卫 ----

// 未登录 401（success=false + 标准错误体）
export async function requireUser(event: H3Event): Promise<PublicUser> {
  const user = await getCurrentUser(event)
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: '请先登录' })
  }
  return user
}

// 角色守卫：仅 owner / admin 放行，其余（含未登录）分别 401 / 403
export async function requireAdmin(event: H3Event): Promise<PublicUser> {
  const user = await requireUser(event)
  if (user.role !== 'owner' && user.role !== 'admin') {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: '需要管理员权限' })
  }
  return user
}

// v2 R9 管理后台守卫（D-033）——
// 仅站长（owner）放行：改角色 / 禁用启用 / 删除用户 / 站点配置
export async function requireOwner(event: H3Event): Promise<PublicUser> {
  const user = await requireUser(event)
  if (user.role !== 'owner') {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: '仅站长可执行该操作' })
  }
  return user
}

// 管理员或站长放行：内容审核删除 / 用户列表查看
export async function requireAdminOrOwner(event: H3Event): Promise<PublicUser> {
  const user = await requireUser(event)
  if (user.role !== 'owner' && user.role !== 'admin') {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: '需要管理员或站长权限' })
  }
  return user
}

// 站长账号保护（D-033）：owner 不可被降权、禁用或删除（任何入口都不允许）
export function assertNotOwner(target: { id: number; role: string } | null | undefined): void {
  if (target && target.role === 'owner') {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: '不能对站长账号执行该操作' })
  }
}

// ---- 请求体与校验 ----

export interface JsonBody {
  [key: string]: unknown
}

// 写接口只接受 application/json（DATABASE.md §17）
export async function readJsonBody(event: H3Event): Promise<JsonBody> {
  const contentType = (getRequestHeader(event, 'content-type') || '').toLowerCase()
  if (!contentType.includes('application/json')) {
    throw createError({ statusCode: 415, statusMessage: 'Unsupported Media Type', message: 'Content-Type 必须为 application/json' })
  }
  const body = await readBody(event).catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request', message: '请求体必须为 JSON 对象' })
  }
  return body as JsonBody
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizeEmail(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

export function isValidEmail(email: string): boolean {
  return email.length > 0 && email.length <= 254 && EMAIL_RE.test(email)
}

export function isValidNickname(value: unknown): boolean {
  if (typeof value !== 'string') return false
  const nickname = value.trim()
  return nickname.length >= 1 && nickname.length <= 20
}

// 密码 ≥8 位，且同时含字母与数字（DATABASE.md §4.3）
export function isValidPassword(value: unknown): boolean {
  if (typeof value !== 'string') return false
  return value.length >= 8 && value.length <= 128 && /[A-Za-z]/.test(value) && /\d/.test(value)
}

// 兜底：即使传了 role/status 也只按 user/active 落库
export const REGISTER_DEFAULTS = { role: 'user' as const, status: 'active' as const }
