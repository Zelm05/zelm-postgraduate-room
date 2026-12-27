// 日期格式化（纯字符串处理，SSR 与客户端时区一致）：DB 存 'YYYY-MM-DD HH:MM:SS'
export function formatDateTime(value: string): string {
  if (!value) return ''
  return value.slice(0, 16)
}

export function toDateTimeAttr(value: string): string {
  if (!value) return ''
  return value.includes('T') ? value : value.replace(' ', 'T') + 'Z'
}
