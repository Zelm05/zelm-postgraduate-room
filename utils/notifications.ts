// 阶段 7（m15398）：通知未读数纯函数（无 Nuxt 依赖，SSR/客户端/测试共用）
// 徽章文案：0 不显示（空串）；1–99 显示原数；>99 显示 99+。
export function normalizeUnreadCount(value: unknown): number {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.trunc(n)
}

export function formatUnreadBadge(count: unknown): string {
  const n = normalizeUnreadCount(count)
  if (n <= 0) return ''
  return n > 99 ? '99+' : String(n)
}

export function unreadAriaLabel(count: unknown): string {
  const n = normalizeUnreadCount(count)
  return n > 0 ? '通知，未读 ' + n + ' 条' : '通知，没有未读通知'
}

