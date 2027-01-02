// 关键词搜索纯函数（F1）：与 queries/publicFeed.ts 的 escapeLikePattern 同一口径
// LIKE 通配符转义配合 ESCAPE '\'：先转义反斜杠自身，再转义 % 与 _

/** 归一化关键词：trim + 按码点截断到 max 字；空串返回 null */
export function normalizeKeyword(raw: string | null | undefined, max = 60): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  const clipped = Array.from(trimmed).slice(0, Math.max(1, Math.trunc(max))).join('')
  return clipped || null
}

/** 转义 LIKE 通配符（配合 ESCAPE '\'）并包上前后 %；空关键词返回 null */
export function escapeLikePattern(keyword: string): string {
  return keyword.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_')
}

export function likePattern(keyword: string | null | undefined): string | null {
  const normalized = normalizeKeyword(keyword)
  if (!normalized) return null
  return '%' + escapeLikePattern(normalized) + '%'
}
