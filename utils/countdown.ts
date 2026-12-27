// 倒计时天数纯函数（m14200 阶段 D4）：按东八区（UTC+8）日历日计算；
// 首页胶囊与工具页倒计时卡共用同一实现，同一时刻输出一致。
// 返回：距目标日期的整天数（>=0）；日期非法或已过期返回 null。
const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_MS = 86400000
const TZ_OFFSET_MS = 8 * 3600 * 1000

export function computeCountdownDays(dateText: string, now: number = Date.now()): number | null {
  const m = DATE_ONLY_RE.exec(String(dateText ?? '').trim())
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  // 校验真实日历日期（如 2026-02-30 非法）
  const probe = new Date(Date.UTC(year, month - 1, day))
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null
  const targetDay = Math.floor(Date.UTC(year, month - 1, day) / DAY_MS)
  const todayDay = Math.floor((now + TZ_OFFSET_MS) / DAY_MS)
  const diff = targetDay - todayDay
  return diff >= 0 ? diff : null
}

/** 是否为合法的 YYYY-MM-DD 日历日期（用于区分「日期格式不正确」与「已过期」） */
export function isValidCountdownDate(dateText: string): boolean {
  const m = DATE_ONLY_RE.exec(String(dateText ?? '').trim())
  if (!m) return false
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  const probe = new Date(Date.UTC(year, month - 1, day))
  return probe.getUTCFullYear() === year && probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day
}
