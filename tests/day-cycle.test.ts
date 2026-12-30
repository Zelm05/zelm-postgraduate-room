import { describe, expect, it } from 'vitest'
import {
  DAY_CYCLE_ANCHORS,
  DAY_MINUTES,
  buildDayCycleBodyStyle,
  buildDayCycleStyles,
  compositeBackground,
  contrastRatio,
  interpolateAt,
  minutesOfDay,
  phaseAt,
  sampleDayCycle,
  type Rgb,
} from '../utils/day-cycle'

// 暖灯书房定值：--color-ink / ink-soft / ink-faint / accent
const INK: Rgb = [245, 238, 224]
const INK_SOFT: Rgb = [205, 194, 175]
const INK_FAINT: Rgb = [165, 155, 140]
const ACCENT: Rgb = [224, 170, 90]

// 明度上限：任一时刻合成底色不超过 RGB 62 52 36（DESIGN_SYSTEM §2.12 暖色版）
const MAX_R: Rgb = [62, 52, 36]

function close(a: Rgb, b: Rgb, epsilon = 4): boolean {
  return Math.abs(a[0] - b[0]) <= epsilon && Math.abs(a[1] - b[1]) <= epsilon && Math.abs(a[2] - b[2]) <= epsilon
}

describe('U3 昼夜循环时间曲线（utils/day-cycle.ts）', () => {
  it('锚点表首尾闭合且覆盖 00:00–24:00', () => {
    expect(DAY_CYCLE_ANCHORS[0].minute).toBe(0)
    expect(DAY_CYCLE_ANCHORS[DAY_CYCLE_ANCHORS.length - 1].minute).toBe(DAY_MINUTES)
    const first = DAY_CYCLE_ANCHORS[0].sky
    const last = DAY_CYCLE_ANCHORS[DAY_CYCLE_ANCHORS.length - 1].sky
    expect(last).toEqual(first)
    for (let i = 1; i < DAY_CYCLE_ANCHORS.length; i++) {
      expect(DAY_CYCLE_ANCHORS[i].minute).toBeGreaterThan(DAY_CYCLE_ANCHORS[i - 1].minute)
    }
  })

  it('关键整点的 phase 正确', () => {
    expect(interpolateAt(0).phase).toBe('night')
    expect(interpolateAt(5 * 60 + 59).phase).toBe('dawn')
    expect(interpolateAt(6 * 60).phase).toBe('dawn')
    expect(interpolateAt(12 * 60).phase).toBe('day')
    expect(interpolateAt(18 * 60).phase).toBe('dusk')
    expect(interpolateAt(23 * 60 + 59).phase).toBe('night')
    expect(phaseAt(300)).toBe('dawn')
    expect(phaseAt(480)).toBe('day')
    expect(phaseAt(960)).toBe('dusk')
    expect(phaseAt(1140)).toBe('night')
    expect(phaseAt(1440)).toBe('night')
    expect(phaseAt(-1)).toBe('night')
  })

  it('关键整点的插值输出落在相邻锚点之间', () => {
    const midnight = interpolateAt(0)
    const noon = interpolateAt(720)
    const dusk = interpolateAt(18 * 60)
    const late = interpolateAt(23 * 60 + 59)

    // 00:00 = 深夜满强度星空
    expect(midnight.sky.starOpacity).toBeGreaterThan(0.95)
    expect(midnight.sky.dotOpacity).toBeGreaterThan(0.85)
    expect(midnight.progress).toBe(0)
    // 中午星点最淡但不归零
    expect(noon.sky.starOpacity).toBeGreaterThan(0)
    expect(noon.sky.starOpacity).toBeLessThan(0.2)
    expect(noon.progress).toBeCloseTo(0.5, 5)
    // 黄昏地平线暖色更亮（红通道 > 蓝通道）
    expect(dusk.sky.horizon[0]).toBeGreaterThan(dusk.sky.horizon[2])
    expect(dusk.sky.horizonAlpha).toBeGreaterThan(noon.sky.horizonAlpha)
    // 白天光晕偏琥珀暖光（红 > 蓝）
    expect(noon.sky.glowA[0]).toBeGreaterThan(noon.sky.glowA[2])
    // 23:59 已回到深夜强度
    expect(late.sky.starOpacity).toBeGreaterThan(0.95)
  })

  it('23:59 与 00:00 连续无跳变', () => {
    const a = interpolateAt(23 * 60 + 59)
    const b = interpolateAt(0)
    expect(close(a.sky.base, b.sky.base, 1)).toBe(true)
    expect(close(a.sky.glowA, b.sky.glowA, 2)).toBe(true)
    expect(close(a.sky.horizon, b.sky.horizon, 2)).toBe(true)
    expect(Math.abs(a.sky.starOpacity - b.sky.starOpacity)).toBeLessThan(0.01)
    expect(Math.abs(a.sky.dotOpacity - b.sky.dotOpacity)).toBeLessThan(0.01)
    expect(Math.abs(a.sky.driftSpeed - b.sky.driftSpeed)).toBeLessThan(1)
    expect(close(compositeBackground(a.sky), compositeBackground(b.sky), 2)).toBe(true)
  })

  it('按 Asia/Shanghai 取时分，不受运行环境时区影响', () => {
    // 同一 UTC 时刻：Shanghai 12:00（day），UTC 04:00（night）
    const t = new Date('2026-01-01T04:00:00Z')
    expect(minutesOfDay(t, 'Asia/Shanghai')).toBe(12 * 60)
    expect(minutesOfDay(t, 'UTC')).toBe(4 * 60)
    expect(sampleDayCycle(t, 'Asia/Shanghai').phase).toBe('day')
    expect(sampleDayCycle(t, 'UTC').phase).toBe('night')
    // 默认时区即 Asia/Shanghai
    expect(sampleDayCycle(t).phase).toBe('day')
  })

  it('24 个整点采样：合成底色对比度全部达标', () => {
    for (let hour = 0; hour < 24; hour++) {
      const sky = interpolateAt(hour * 60).sky
      const bg = compositeBackground(sky)
      expect(bg[0], hour + 'h R').toBeLessThanOrEqual(MAX_R[0])
      expect(bg[1], hour + 'h G').toBeLessThanOrEqual(MAX_R[1])
      expect(bg[2], hour + 'h B').toBeLessThanOrEqual(MAX_R[2])
      expect(contrastRatio(INK, bg), hour + 'h ink').toBeGreaterThanOrEqual(11)
      expect(contrastRatio(INK_SOFT, bg), hour + 'h ink-soft').toBeGreaterThanOrEqual(6.4)
      expect(contrastRatio(INK_FAINT, bg), hour + 'h ink-faint').toBeGreaterThanOrEqual(4.6)
      expect(contrastRatio(ACCENT, bg), hour + 'h accent').toBeGreaterThanOrEqual(4.6)
    }
  })

  it('全天逐分钟采样（1440 分钟）明度峰值不超过上限', () => {
    let maxR = 0
    let maxG = 0
    let maxB = 0
    let minFaint = Infinity
    for (let m = 0; m < DAY_MINUTES; m++) {
      const bg = compositeBackground(interpolateAt(m).sky)
      maxR = Math.max(maxR, bg[0])
      maxG = Math.max(maxG, bg[1])
      maxB = Math.max(maxB, bg[2])
      minFaint = Math.min(minFaint, contrastRatio(INK_FAINT, bg))
    }
    expect(maxR).toBeLessThanOrEqual(MAX_R[0])
    expect(maxG).toBeLessThanOrEqual(MAX_R[1])
    expect(maxB).toBeLessThanOrEqual(MAX_R[2])
    expect(minFaint).toBeGreaterThanOrEqual(4.6)
  })

  it('样式构造输出 rgb 字符串且随天空变化', () => {
    const night = buildDayCycleStyles(interpolateAt(0).sky)
    const noon = buildDayCycleStyles(interpolateAt(720).sky)
    expect(night.base).toMatch(/^rgb\(/)
    expect(night.glowA).toContain('radial-gradient')
    expect(night.horizon).toContain('radial-gradient')
    expect(night.base).not.toBe(noon.base)
    expect(night.glowA).not.toBe(noon.glowA)

    const bodyNight = buildDayCycleBodyStyle(interpolateAt(0).sky)
    const bodyNoon = buildDayCycleBodyStyle(interpolateAt(720).sky)
    expect(bodyNight).toContain('--pattern-dot-opacity:')
    expect(bodyNight).toContain('--pattern-sparkle-opacity:')
    expect(bodyNight).not.toBe(bodyNoon)
  })
})
