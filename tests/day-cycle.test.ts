import { describe, expect, it } from 'vitest'
import {
  DAY_CYCLE_ANCHORS,
  DAY_MINUTES,
  PHASES,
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

// 四时段代表色（03-moss-sill.html PHASES）与对比度门槛
const INK_MIN = 4.5
const SOFT_MIN = 4.5
const FAINT_MIN = 4.5
const ACC_MIN = 4.5
const ON_ACC_MIN = 4.5
const INK_CARD_MIN = 4.5
const ACC_CARD_MIN = 4.5

function close(a: Rgb, b: Rgb, epsilon = 2): boolean {
  return Math.abs(a[0] - b[0]) <= epsilon && Math.abs(a[1] - b[1]) <= epsilon && Math.abs(a[2] - b[2]) <= epsilon
}

function assertPhaseContrast(sky: typeof PHASES.day) {
  expect(contrastRatio(sky.ink, sky.bg1)).toBeGreaterThanOrEqual(INK_MIN)
  expect(contrastRatio(sky.soft, sky.bg1)).toBeGreaterThanOrEqual(SOFT_MIN)
  expect(contrastRatio(sky.faint, sky.bg1)).toBeGreaterThanOrEqual(FAINT_MIN)
  expect(contrastRatio(sky.acc, sky.bg1)).toBeGreaterThanOrEqual(ACC_MIN)
  expect(contrastRatio(sky.on, sky.acc)).toBeGreaterThanOrEqual(ON_ACC_MIN)
  expect(contrastRatio(sky.ink, sky.card)).toBeGreaterThanOrEqual(INK_CARD_MIN)
  expect(contrastRatio(sky.acc, sky.card)).toBeGreaterThanOrEqual(ACC_CARD_MIN)
  const bg = compositeBackground(sky)
  expect(contrastRatio(sky.ink, bg)).toBeGreaterThanOrEqual(INK_MIN)
  expect(contrastRatio(sky.soft, bg)).toBeGreaterThanOrEqual(SOFT_MIN)
  expect(contrastRatio(sky.faint, bg)).toBeGreaterThanOrEqual(FAINT_MIN)
  expect(contrastRatio(sky.acc, bg)).toBeGreaterThanOrEqual(ACC_MIN)
}

describe('T3 真实时间昼夜循环曲线（utils/day-cycle.ts）', () => {
  it('九锚点首尾闭合且覆盖 00:00–24:00', () => {
    expect(DAY_CYCLE_ANCHORS.map((a) => a.minute)).toEqual([0, 300, 390, 480, 720, 960, 1080, 1140, 1440])
    expect(DAY_CYCLE_ANCHORS[0].sky).toEqual(DAY_CYCLE_ANCHORS[DAY_CYCLE_ANCHORS.length - 1].sky)
    expect(DAY_CYCLE_ANCHORS[0].sky).toEqual(PHASES.night)
    expect(DAY_CYCLE_ANCHORS[0].sky).toEqual(PHASES.night)
    expect(DAY_CYCLE_ANCHORS[2].sky).toEqual(PHASES.dawn)
    expect(DAY_CYCLE_ANCHORS[3].sky).toEqual(PHASES.day)
    expect(DAY_CYCLE_ANCHORS[5].sky).toEqual(PHASES.dusk)
  })

  it('phaseAt 边界与关键整点正确', () => {
    expect(phaseAt(0)).toBe('night')
    expect(phaseAt(5 * 60 + 59)).toBe('dawn')
    expect(phaseAt(6 * 60)).toBe('dawn')
    expect(phaseAt(12 * 60)).toBe('day')
    expect(phaseAt(18 * 60)).toBe('dusk')
    expect(phaseAt(23 * 60 + 59)).toBe('night')
    expect(phaseAt(300)).toBe('dawn')
    expect(phaseAt(480)).toBe('day')
    expect(phaseAt(960)).toBe('dusk')
    expect(phaseAt(1140)).toBe('night')
    expect(phaseAt(1440)).toBe('night')
    expect(phaseAt(-1)).toBe('night')
    expect(interpolateAt(0).phase).toBe('night')
    expect(interpolateAt(5 * 60 + 59).phase).toBe('dawn')
    expect(interpolateAt(6 * 60).phase).toBe('dawn')
    expect(interpolateAt(12 * 60).phase).toBe('day')
    expect(interpolateAt(18 * 60).phase).toBe('dusk')
    expect(interpolateAt(23 * 60 + 59).phase).toBe('night')
  })

  it('按 Asia/Shanghai 取时分，不受运行环境时区影响', () => {
    const t = new Date('2026-01-01T04:00:00Z')
    expect(minutesOfDay(t, 'Asia/Shanghai')).toBe(12 * 60)
    expect(minutesOfDay(t, 'UTC')).toBe(4 * 60)
    expect(sampleDayCycle(t, 'Asia/Shanghai').phase).toBe('day')
    expect(sampleDayCycle(t, 'UTC').phase).toBe('night')
    expect(sampleDayCycle(t).phase).toBe('day')
    expect(interpolateAt(0).progress).toBe(0)
    expect(interpolateAt(720).progress).toBeCloseTo(0.5, 5)
  })

  it('23:59 与 00:00 连续无跳变', () => {
    const a = interpolateAt(23 * 60 + 59)
    const b = interpolateAt(0)
    expect(close(a.sky.bg1, b.sky.bg1)).toBe(true)
    expect(close(a.sky.ink, b.sky.ink)).toBe(true)
    expect(close(a.sky.leafC, b.sky.leafC)).toBe(true)
    expect(Math.abs(a.sky.starOp - b.sky.starOp)).toBeLessThan(0.01)
    expect(Math.abs(a.sky.leafOp - b.sky.leafOp)).toBeLessThan(0.01)
    expect(close(compositeBackground(a.sky), compositeBackground(b.sky))).toBe(true)
  })

  it('四时段代表色对比度全部达标', () => {
    for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
      assertPhaseContrast(PHASES[phase])
    }
  })

  it('24 整点与 1440 分钟采样对比度全部达标', () => {
    for (let hour = 0; hour < 24; hour++) assertPhaseContrast(interpolateAt(hour * 60).sky)
    for (let m = 0; m < DAY_MINUTES; m++) assertPhaseContrast(interpolateAt(m).sky)
  })

  it('body 变量串含全量时段变量且 dawn ≠ night', () => {
    const dawn = buildDayCycleBodyStyle(PHASES.dawn)
    const night = buildDayCycleBodyStyle(PHASES.night)
    for (const key of [
      '--color-ink', '--bg1', '--bg2', '--bg3', '--orb', '--orbOp', '--orbX', '--orbY',
      '--sunOp', '--sunX', '--sunY', '--sunC', '--raysOp', '--raysC', '--starOp',
      '--moteC', '--moteOp', '--vgOp', '--dappleOp', '--leafOp', '--leafC',
      '--pattern-dot-opacity', '--pattern-sparkle-opacity',
    ]) {
      expect(dawn).toContain(key + ':')
      expect(night).toContain(key + ':')
    }
    expect(dawn).not.toBe(night)
  })

  it('T5.0 夜间危险色与珊瑚文字色覆写及对比度达标', () => {
    const night = buildDayCycleBodyStyle(PHASES.night)
    const day = buildDayCycleBodyStyle(PHASES.day)
    expect(night).toContain('--color-danger: 248 138 122;')
    expect(night).toContain('--color-coral-text: 242 160 120;')
    expect(day).toContain('--color-danger: 176 61 45;')
    expect(contrastRatio([248, 138, 122], PHASES.night.card)).toBeGreaterThanOrEqual(4.5)
  })

  it('样式构造输出 rgb/radial-gradient 且随天空变化', () => {
    const dawn = buildDayCycleStyles(PHASES.dawn)
    const night = buildDayCycleStyles(PHASES.night)
    expect(dawn.base).toContain('linear-gradient')
    expect(dawn.base).toContain('rgb(')
    expect(dawn.orb).toContain('radial-gradient')
    expect(dawn.sun).toContain('radial-gradient')
    expect(dawn.base).not.toBe(night.base)
    expect(dawn.orb).not.toBe(night.orb)
    expect(dawn.leaf).not.toBe(night.leaf)
  })

  it('T6 柔光束用 conic-gradient 且不含硬边 repeating-linear', () => {
    for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
      const s = buildDayCycleStyles(PHASES[phase])
      expect(s.sunRays).toContain('conic-gradient')
      expect(s.sunRays).not.toContain('repeating-linear-gradient')
      expect(s.sunRays).toContain('transparent')
    }
  })

  it('T6 四时段 accent-soft 派生值对比度达标（accent / ink 对 accent-soft）', () => {
    for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
      const sky = PHASES[phase]
      const style = buildDayCycleBodyStyle(sky)
      const part = style.split('--color-accent-soft: ')[1]?.split(';')[0]?.trim()
      expect(part).toBeTruthy()
      const softBg = part!.split(' ').map(Number) as Rgb
      expect(softBg).toHaveLength(3)
      expect(contrastRatio(sky.acc, softBg)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(sky.ink, softBg)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('T7 border-strong 派生值对 bg1 对比度在 1440 分钟逐点 ≥ 3.0', () => {
    let worst = { minute: 0, ratio: Infinity }
    for (let m = 0; m < DAY_MINUTES; m++) {
      const sky = interpolateAt(m).sky
      const style = buildDayCycleBodyStyle(sky)
      const part = style.split('--color-border-strong: ')[1]?.split(';')[0]?.trim()
      expect(part).toBeTruthy()
      const strong = part!.split(' ').map(Number) as Rgb
      expect(strong).toHaveLength(3)
      const ratio = contrastRatio(strong, sky.bg1)
      if (ratio < worst.ratio) worst = { minute: m, ratio }
      expect(ratio).toBeGreaterThanOrEqual(3.0)
    }
    expect(worst.ratio).toBeGreaterThanOrEqual(3.0)
  })
})
