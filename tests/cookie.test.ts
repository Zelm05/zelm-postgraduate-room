import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createSession, clearSessionCookie, cookieOptions, clearCookieOptions, isHttps, SESSION_COOKIE, SESSION_MAX_AGE } from '../server/utils/auth'

interface FakeResponse {
  headers: Map<string, string | string[]>
  getHeader(name: string): string | string[] | undefined
  setHeader(name: string, value: string | string[]): void
  appendHeader(name: string, value: string | string[]): void
  removeHeader(name: string): void
}

function createEvent(headers: Record<string, string> = {}, protocol: 'http' | 'https' = 'http') {
  const store = new Map<string, string | string[]>()
  const response: FakeResponse = {
    headers: store,
    getHeader: (name) => store.get(name.toLowerCase()),
    setHeader: (name, value) => { store.set(name.toLowerCase(), value) },
    appendHeader: (name, value) => {
      const key = name.toLowerCase()
      const prev = store.get(key)
      if (!prev) store.set(key, value)
      else store.set(key, [...(Array.isArray(prev) ? prev : [prev]), ...(Array.isArray(value) ? value : [value])])
    },
    removeHeader: (name) => { store.delete(name.toLowerCase()) },
  }
  const event = {
    node: {
      req: {
        headers: Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])),
        connection: { encrypted: protocol === 'https' },
      },
      res: response,
    },
    headers: new Headers(),
    context: {},
    path: '/api/test',
    method: 'POST',
  }
  return event as unknown as Parameters<typeof cookieOptions>[0]
}

function createFakeDb() {
  const calls: unknown[] = []
  return {
    calls,
    prepare(sql: string) {
      return {
        bind(...args: unknown[]) {
          calls.push({ type: 'bind', sql, args })
          return { run: async () => ({ success: true }), first: async () => null, all: async () => ({ results: [] }) }
        },
      }
    },
  } as unknown as Parameters<typeof createSession>[1]
}

function setCookieHeader(event: ReturnType<typeof createEvent>): string {
  const raw = (event.node.res as unknown as FakeResponse).headers.get('set-cookie')
  if (Array.isArray(raw)) return raw.join('\n')
  return String(raw ?? '')
}

describe('会话 Cookie 安全基线（m14200 E1）', () => {
  it('cookieOptions：httpOnly / sameSite=lax / path=/ / maxAge=30 天', () => {
    const event = createEvent({}, 'http')
    const opts = cookieOptions(event as never) as { httpOnly: boolean; secure: boolean; sameSite: string; path: string; maxAge: number }
    expect(opts.httpOnly).toBe(true)
    expect(opts.sameSite).toBe('lax')
    expect(opts.path).toBe('/')
    expect(opts.maxAge).toBe(SESSION_MAX_AGE)
    expect(SESSION_MAX_AGE).toBe(60 * 60 * 24 * 30)
  })

  it('HTTPS（x-forwarded-proto / cf-visitor / 直连）下 secure=true', () => {
    expect(isHttps(createEvent({ 'x-forwarded-proto': 'https' }, 'http') as never)).toBe(true)
    expect(isHttps(createEvent({ 'x-forwarded-proto': 'https, http' }, 'http') as never)).toBe(true)
    expect(isHttps(createEvent({ 'x-forwarded-proto': 'http' }, 'http') as never)).toBe(false)
    expect(isHttps(createEvent({ 'cf-visitor': JSON.stringify({ scheme: 'https' }) }, 'http') as never)).toBe(true)
    expect(isHttps(createEvent({}, 'https') as never)).toBe(true)
    expect(isHttps(createEvent({}, 'http') as never)).toBe(false)
  })

  it('本地 http://127.0.0.1 下 secure=false', () => {
    const event = createEvent({ host: '127.0.0.1:8787' }, 'http')
    expect(cookieOptions(event as never).secure).toBe(false)
  })

  it('createSession 写入的 Set-Cookie 属性完整', async () => {
    const event = createEvent({ 'x-forwarded-proto': 'https' }, 'http')
    await createSession(event as never, createFakeDb(), 2)
    const header = setCookieHeader(event)
    expect(header).toContain(SESSION_COOKIE + '=')
    expect(header).toContain('HttpOnly')
    expect(header).toContain('Secure')
    expect(header).toContain('SameSite=Lax')
    expect(header).toContain('Path=/')
    expect(header).toContain('Max-Age=' + SESSION_MAX_AGE)
  })

  it('HTTP 本地下 createSession 不带 Secure（本地开发可回传）', async () => {
    const event = createEvent({ host: '127.0.0.1:8787' }, 'http')
    await createSession(event as never, createFakeDb(), 2)
    const header = setCookieHeader(event)
    expect(header).not.toContain('Secure')
    expect(header).toContain('HttpOnly')
  })

  it('clearSessionCookie 属性与创建一致（除 maxAge=0）', async () => {
    const event = createEvent({ 'x-forwarded-proto': 'https' }, 'http')
    await createSession(event as never, createFakeDb(), 2)
    const created = setCookieHeader(event)
    const clearEvent = createEvent({ 'x-forwarded-proto': 'https' }, 'http')
    clearSessionCookie(clearEvent as never)
    const cleared = setCookieHeader(clearEvent)
    expect(cleared).toContain(SESSION_COOKIE + '=;')
    expect(cleared).toContain('HttpOnly')
    expect(cleared).toContain('Secure')
    expect(cleared).toContain('SameSite=Lax')
    expect(cleared).toContain('Path=/')
    expect(cleared).toContain('Max-Age=0')
    const clearOpts = clearCookieOptions(clearEvent as never) as Record<string, unknown>
    expect(clearOpts.maxAge).toBeUndefined()
    expect(clearOpts.httpOnly).toBe(true)
    expect(clearOpts.secure).toBe(true)
    expect(clearOpts.sameSite).toBe('lax')
    expect(clearOpts.path).toBe('/')
  })

  it('__Host- 前缀暂不启用（会话 Cookie 名保持 zelm_session）', () => {
    expect(SESSION_COOKIE).toBe('zelm_session')
    expect(SESSION_COOKIE.startsWith('__Host-')).toBe(false)
  })
})

describe('全站 Cookie 扫描：无第三方 / 追踪 Cookie 写入', () => {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const skip = new Set(['node_modules', '.nuxt', '.output', '.wrangler', '.git', 'tests', 'docs'])
  const files: string[] = []
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(entry.name)) continue
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (/\.(vue|ts|js|mjs)$/.test(entry.name)) files.push(full)
    }
  }
  walk(root)
  const hits: Array<{ file: string; line: string }> = []
  const patterns = [/document\.cookie/, /useCookie\s*\(/, /setCookie\s*\(/, /deleteCookie\s*\(/, /cookie\s*=\s*['"]/, /analytics|gtag|fbq|_ga\b/]
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8')
    for (const line of text.split('\n')) {
      if (patterns.some((re) => re.test(line))) hits.push({ file: path.relative(root, file), line: line.trim() })
    }
  }
  it('只有 server/utils/auth.ts 与 auth 相关服务端文件写 Cookie，无 document.cookie / useCookie / 第三方追踪', () => {
    const bad = hits.filter((h) => /document\.cookie/.test(h.line) || /useCookie/.test(h.line) || /analytics|gtag|fbq|_ga\b/.test(h.line))
    expect(bad).toEqual([])
    const writers = hits.filter((h) => /setCookie\s*\(|deleteCookie\s*\(/.test(h.line)).map((h) => h.file)
    for (const file of writers) {
      expect(['server/utils/auth.ts', 'server/api/auth/logout.post.ts']).toContain(file.replace(/\\/g, '/'))
    }
  })
})
