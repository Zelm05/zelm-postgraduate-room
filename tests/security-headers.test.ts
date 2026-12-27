import { describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const configSource = fs.readFileSync(path.join(root, 'nuxt.config.ts'), 'utf8')

interface RouteRule { headers?: Record<string, string> }

async function loadConfig(nodeEnv: string) {
  vi.resetModules()
  const prev = process.env.NODE_ENV
  process.env.NODE_ENV = nodeEnv
  vi.stubGlobal('defineNuxtConfig', (c: unknown) => c)
  try {
    const mod = await import('../nuxt.config')
    return mod.default as { nitro: { routeRules: Record<string, RouteRule> } }
  } finally {
    if (prev === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = prev
    vi.unstubAllGlobals()
  }
}

describe('安全响应头与分类缓存（m14577 阶段 2）', () => {
  it('nuxt.config.ts 声明了全部安全头与 CSP Report-Only', () => {
    for (const key of [
      'X-Content-Type-Options',
      'Referrer-Policy',
      'X-Frame-Options',
      'Permissions-Policy',
      'Strict-Transport-Security',
      'Content-Security-Policy-Report-Only',
    ]) expect(configSource, key).toContain(key)
  })

  it('生产环境：全局默认头（routeRules /**）包含预期值（含 HSTS）', async () => {
    const { nitro } = await loadConfig('production')
    const h = nitro.routeRules['/**'].headers!
    expect(h['X-Content-Type-Options']).toBe('nosniff')
    expect(h['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
    expect(h['X-Frame-Options']).toBe('DENY')
    expect(h['Permissions-Policy']).toBe('camera=(), microphone=(), geolocation=()')
    expect(h['Strict-Transport-Security']).toBe('max-age=31536000; includeSubDomains')
  })

  it('开发环境：不下发 HSTS，其余安全头仍在', async () => {
    const { nitro } = await loadConfig('development')
    const h = nitro.routeRules['/**'].headers!
    expect(h['Strict-Transport-Security']).toBeUndefined()
    expect(h['X-Content-Type-Options']).toBe('nosniff')
    expect(h['X-Frame-Options']).toBe('DENY')
  })

  it('CSP 为 Report-Only 且允许 self 与 Cloudflare/Supabase 现有资源域', async () => {
    const { nitro } = await loadConfig('production')
    const h = nitro.routeRules['/**'].headers!
    expect(h['Content-Security-Policy']).toBeUndefined()
    const csp = h['Content-Security-Policy-Report-Only']
    expect(csp).toBeTruthy()
    expect(csp).toContain("default-src 'self'")
    expect(csp).toContain('https://static.cloudflareinsights.com')
    expect(csp).toContain('https://*.supabase.co')
    expect(csp).toContain("frame-ancestors 'none'")
  })

  it('routeRules：静态资源长缓存 immutable，/api/** 一律 no-store，SSR 页面无共享缓存', async () => {
    const { nitro } = await loadConfig('production')
    const rules = nitro.routeRules
    const IMMUTABLE = 'public, max-age=31536000, immutable'
    expect(rules['/images/**'].headers!['Cache-Control']).toBe(IMMUTABLE)
    expect(rules['/_nuxt/**'].headers!['Cache-Control']).toBe(IMMUTABLE)
    expect(rules['/favicon.svg'].headers!['Cache-Control']).toBe(IMMUTABLE)
    expect(rules['/robots.txt'].headers!['Cache-Control']).toBe(IMMUTABLE)
    expect(rules['/api/**'].headers!['Cache-Control']).toBe('no-store')
    // SSR 页面（/**）不带共享缓存头
    expect(rules['/**'].headers!['Cache-Control']).toBeUndefined()
    expect(new Set(Object.keys(rules))).toEqual(new Set(['/**', '/images/**', '/_nuxt/**', '/favicon.svg', '/robots.txt', '/api/**']))
  })
})
