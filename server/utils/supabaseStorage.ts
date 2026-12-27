import { createError, type H3Event } from 'h3'

// v6 D-044 文件存储（Supabase Storage REST API，原生 fetch，零新增依赖）。
// 凭证只从运行时环境读取（Worker Secrets 或本地进程环境变量），绝不落盘、绝不回显、绝不写日志。
// 环境变量：SUPABASE_URL、SUPABASE_SERVICE_ROLE_KEY、SUPABASE_BUCKET；SUPABASE_API_URL 仅测试覆写。

interface StorageEnv {
  SUPABASE_URL?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  SUPABASE_BUCKET?: string
  SUPABASE_API_URL?: string
}

const DEFAULT_BUCKET = 'zelm-attachments'

function storageEnv(event: H3Event): StorageEnv {
  const cf = (event.context as { cloudflare?: { env?: StorageEnv } }).cloudflare
  const fromCf = cf?.env ?? {}
  const proc = (typeof process !== 'undefined' ? process.env : {}) as StorageEnv
  return {
    SUPABASE_URL: (fromCf.SUPABASE_URL || proc.SUPABASE_URL || '').trim().replace(/\/+$/, ''),
    SUPABASE_SERVICE_ROLE_KEY: (fromCf.SUPABASE_SERVICE_ROLE_KEY || proc.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
    SUPABASE_BUCKET: (fromCf.SUPABASE_BUCKET || proc.SUPABASE_BUCKET || '').trim() || DEFAULT_BUCKET,
    SUPABASE_API_URL: (fromCf.SUPABASE_API_URL || proc.SUPABASE_API_URL || '').trim().replace(/\/+$/, ''),
  }
}

export function isStorageConfigured(event: H3Event): boolean {
  const env = storageEnv(event)
  return !!env.SUPABASE_URL && !!env.SUPABASE_SERVICE_ROLE_KEY && !!env.SUPABASE_BUCKET
}

export function assertStorageConfigured(event: H3Event): void {
  if (!isStorageConfigured(event)) {
    throw createError({ statusCode: 503, statusMessage: 'Service Unavailable', message: '存储服务尚未配置，请联系站长' })
  }
}

function apiBase(env: StorageEnv): string {
  return env.SUPABASE_API_URL || env.SUPABASE_URL || ''
}

/** 公共读 URL 前缀：{SUPABASE_URL}/storage/v1/object/public/{bucket}/（阶段 8：用于把正文附件 URL 反解回 storage_path） */
export function publicObjectPrefix(event: H3Event): string {
  const env = storageEnv(event)
  return env.SUPABASE_URL + '/storage/v1/object/public/' + encodeURIComponent(env.SUPABASE_BUCKET || DEFAULT_BUCKET) + '/'
}

/** 公共读 URL：{SUPABASE_URL}/storage/v1/object/public/{bucket}/{path} */
export function storagePublicUrl(event: H3Event, path: string): string {
  const env = storageEnv(event)
  return env.SUPABASE_URL + '/storage/v1/object/public/' + encodeURIComponent(env.SUPABASE_BUCKET || DEFAULT_BUCKET) + '/' + path
}

function objectUrl(event: H3Event, path: string): string {
  const env = storageEnv(event)
  return apiBase(env) + '/storage/v1/object/' + encodeURIComponent(env.SUPABASE_BUCKET || DEFAULT_BUCKET) + '/' + path
}

function authHeaders(event: H3Event): Record<string, string> {
  const env = storageEnv(event)
  return {
    Authorization: 'Bearer ' + (env.SUPABASE_SERVICE_ROLE_KEY || ''),
    apikey: env.SUPABASE_SERVICE_ROLE_KEY || '',
  }
}

// 上传对象（upsert 关闭：路径含随机 UUID，不会覆盖他人文件）。失败统一 502，不把上游响应体或密钥带进错误信息
export async function putObject(event: H3Event, path: string, body: ArrayBuffer | Uint8Array, contentType: string): Promise<void> {
  assertStorageConfigured(event)
  let res: Response
  try {
    res = await fetch(objectUrl(event, path), {
      method: 'POST',
      headers: { ...authHeaders(event), 'Content-Type': contentType, 'x-upsert': 'false' },
      body: body as BodyInit,
    })
  } catch {
    throw createError({ statusCode: 502, statusMessage: 'Bad Gateway', message: '文件上传失败，请稍后重试' })
  }
  if (!res.ok) {
    throw createError({ statusCode: 502, statusMessage: 'Bad Gateway', message: '文件上传失败，请稍后重试' })
  }
}

// 删除对象：Supabase 对不存在的对象返回 404，这里视为已删除（幂等）
export async function deleteObject(event: H3Event, path: string): Promise<void> {
  assertStorageConfigured(event)
  let res: Response
  try {
    res = await fetch(objectUrl(event, path), { method: 'DELETE', headers: authHeaders(event) })
  } catch {
    throw createError({ statusCode: 502, statusMessage: 'Bad Gateway', message: '文件删除失败，请稍后重试' })
  }
  if (!res.ok && res.status !== 404) {
    throw createError({ statusCode: 502, statusMessage: 'Bad Gateway', message: '文件删除失败，请稍后重试' })
  }
}
