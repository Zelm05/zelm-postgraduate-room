import { describe, expect, it } from 'vitest'
import { computeCountdownDays, isValidCountdownDate } from '../utils/countdown'

// 东八区 2026-12-26 10:00:00
const NOW = Date.parse('2026-12-26T10:00:00+08:00')

describe('computeCountdownDays（东八区日历日）', () => {
  it('当天为 0，未来按整天数', () => {
    expect(computeCountdownDays('2026-12-26', NOW)).toBe(0)
    expect(computeCountdownDays('2026-12-27', NOW)).toBe(1)
    expect(computeCountdownDays('2027-01-01', NOW)).toBe(6)
    expect(computeCountdownDays('2027-12-18', NOW)).toBe(357)
  })

  it('东八区跨日边界：UTC 16:00 即东八区次日 00:00', () => {
    const utc2359 = Date.parse('2026-12-26T15:59:59Z')
    const utc0000 = Date.parse('2026-12-26T16:00:00Z')
    expect(computeCountdownDays('2026-12-26', utc2359)).toBe(0)
    expect(computeCountdownDays('2026-12-26', utc0000)).toBe(null)
    expect(computeCountdownDays('2026-12-27', utc0000)).toBe(0)
  })

  it('非法日期返回 null', () => {
    for (const bad of ['', '2026-2-3', '2026-02-30', '2026-13-01', 'not-a-date', '2026/12/26', '2026-12-26T00:00:00']) {
      expect(computeCountdownDays(bad, NOW), bad).toBe(null)
      expect(isValidCountdownDate(bad), bad).toBe(false)
    }
  })

  it('过期日期返回 null', () => {
    expect(computeCountdownDays('2026-12-25', NOW)).toBe(null)
    expect(computeCountdownDays('2020-01-01', NOW)).toBe(null)
  })

  it('isValidCountdownDate 对合法日期为 true（含已过期）', () => {
    expect(isValidCountdownDate('2026-12-26')).toBe(true)
    expect(isValidCountdownDate('2020-01-01')).toBe(true)
  })

  it('默认 now 使用当前时间', () => {
    const days = computeCountdownDays('2999-01-01')
    expect(days).not.toBeNull()
    expect(days!).toBeGreaterThan(300000)
  })

  it('非字符串输入安全返回 null', () => {
    expect(computeCountdownDays(undefined as unknown as string, NOW)).toBe(null)
    expect(computeCountdownDays(null as unknown as string, NOW)).toBe(null)
  })
})
