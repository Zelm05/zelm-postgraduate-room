import { createError, type H3Event } from 'h3'
import type { D1DatabaseLike } from '~/types/content'

// D1 绑定仅在本机 Worker / Nitro cloudflare-dev 服务端可见；浏览器产物与 SSR payload 不含 bindings。
// Nitro cloudflare-dev 请求钩子与 cloudflare-module 入口都会把 { request, env, context } 挂到 event.context.cloudflare。
interface CloudflareRequestContext {
  env?: { DB?: D1DatabaseLike }
}

export function getDb(event: H3Event): D1DatabaseLike {
  const cf = (event.context as { cloudflare?: CloudflareRequestContext }).cloudflare
  const db = cf?.env?.DB
  if (!db) {
    throw createError({ statusCode: 500, statusMessage: 'Internal Server Error', message: 'DB binding is unavailable' })
  }
  return db
}
