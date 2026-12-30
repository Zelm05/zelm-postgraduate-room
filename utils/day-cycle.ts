// 真实时间昼夜循环（U3，DESIGN_SYSTEM §2.12；暖灯书房主题暖色锚点）
// 纯函数，不依赖 DOM；时区固定 Asia/Shanghai（测试可传入其他时区对比）。
// 全天底色限定在深色明度上限内：最亮合成色不超过约 RGB 62 52 36，保证浅色文字对比度。

export type Rgb = [number, number, number]
export type DayPhase = 'night' | 'dawn' | 'day' | 'dusk'

export interface DaySky {
  base: Rgb
  glowA: Rgb
  glowB: Rgb
  horizon: Rgb
  glowAAlpha: number
  glowBAlpha: number
  horizonAlpha: number
  starOpacity: number
  dotOpacity: number
  driftSpeed: number
}

export interface DayCycleSample {
  phase: DayPhase
  /** 一天中的进度 0–1（按 Asia/Shanghai 的分钟数 / 1440） */
  progress: number
  sky: DaySky
}

export interface DayCycleAnchor {
  /** 当日分钟数 0–1440；1440 与 0 闭合，保证跨午夜连续 */
  minute: number
  sky: DaySky
}

export const DAY_MINUTES = 1440

export const DAY_CYCLE_ANCHORS: readonly DayCycleAnchor[] = [
  { minute: 0, sky: { base: [10, 9, 8], glowA: [224, 170, 90], glowAAlpha: 0.10, glowB: [120, 90, 60], glowBAlpha: 0.06, horizon: [90, 70, 50], horizonAlpha: 0.04, starOpacity: 1.0, dotOpacity: 0.9, driftSpeed: 90 } },
  { minute: 300, sky: { base: [12, 10, 9], glowA: [224, 170, 90], glowAAlpha: 0.08, glowB: [120, 90, 60], glowBAlpha: 0.05, horizon: [200, 150, 90], horizonAlpha: 0.05, starOpacity: 0.55, dotOpacity: 0.7, driftSpeed: 80 } },
  { minute: 390, sky: { base: [14, 12, 10], glowA: [230, 180, 104], glowAAlpha: 0.07, glowB: [140, 110, 70], glowBAlpha: 0.05, horizon: [220, 150, 90], horizonAlpha: 0.05, starOpacity: 0.30, dotOpacity: 0.55, driftSpeed: 75 } },
  { minute: 480, sky: { base: [20, 16, 12], glowA: [240, 196, 120], glowAAlpha: 0.07, glowB: [170, 130, 80], glowBAlpha: 0.05, horizon: [230, 170, 100], horizonAlpha: 0.03, starOpacity: 0.12, dotOpacity: 0.45, driftSpeed: 65 } },
  { minute: 720, sky: { base: [24, 19, 14], glowA: [244, 204, 130], glowAAlpha: 0.06, glowB: [180, 140, 90], glowBAlpha: 0.05, horizon: [220, 170, 110], horizonAlpha: 0.03, starOpacity: 0.10, dotOpacity: 0.4, driftSpeed: 60 } },
  { minute: 960, sky: { base: [22, 17, 13], glowA: [244, 180, 96], glowAAlpha: 0.08, glowB: [170, 110, 70], glowBAlpha: 0.05, horizon: [230, 150, 90], horizonAlpha: 0.05, starOpacity: 0.22, dotOpacity: 0.5, driftSpeed: 65 } },
  { minute: 1080, sky: { base: [16, 13, 10], glowA: [232, 170, 90], glowAAlpha: 0.08, glowB: [140, 100, 64], glowBAlpha: 0.05, horizon: [200, 130, 80], horizonAlpha: 0.05, starOpacity: 0.5, dotOpacity: 0.7, driftSpeed: 70 } },
  { minute: 1140, sky: { base: [11, 10, 8], glowA: [224, 170, 90], glowAAlpha: 0.09, glowB: [110, 84, 56], glowBAlpha: 0.05, horizon: [120, 90, 64], horizonAlpha: 0.04, starOpacity: 0.8, dotOpacity: 0.85, driftSpeed: 85 } },
  { minute: 1440, sky: { base: [10, 9, 8], glowA: [224, 170, 90], glowAAlpha: 0.10, glowB: [120, 90, 60], glowBAlpha: 0.06, horizon: [90, 70, 50], horizonAlpha: 0.04, starOpacity: 1.0, dotOpacity: 0.9, driftSpeed: 90 } },
]

/** 时段边界（分钟）：[0,300) 夜 [300,480) 清晨 [480,960) 白天 [960,1140) 黄昏 [1140,1440) 夜 */
export function phaseAt(minuteOfDay: number): DayPhase {
  const m = ((minuteOfDay % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES
  if (m < 300) return 'night'
  if (m < 480) return 'dawn'
  if (m < 960) return 'day'
  if (m < 1140) return 'dusk'
  return 'night'
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function lerpRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
}

function lerpSky(a: DaySky, b: DaySky, t: number): DaySky {
  return {
    base: lerpRgb(a.base, b.base, t),
    glowA: lerpRgb(a.glowA, b.glowA, t),
    glowB: lerpRgb(a.glowB, b.glowB, t),
    horizon: lerpRgb(a.horizon, b.horizon, t),
    glowAAlpha: lerp(a.glowAAlpha, b.glowAAlpha, t),
    glowBAlpha: lerp(a.glowBAlpha, b.glowBAlpha, t),
    horizonAlpha: lerp(a.horizonAlpha, b.horizonAlpha, t),
    starOpacity: lerp(a.starOpacity, b.starOpacity, t),
    dotOpacity: lerp(a.dotOpacity, b.dotOpacity, t),
    driftSpeed: lerp(a.driftSpeed, b.driftSpeed, t),
  }
}

/** 按当日分钟数（可为小数）线性插值锚点，跨午夜闭合 */
export function interpolateAt(minuteOfDay: number): DayCycleSample {
  const m = ((minuteOfDay % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES
  for (let i = 0; i < DAY_CYCLE_ANCHORS.length - 1; i++) {
    const a = DAY_CYCLE_ANCHORS[i]
    const b = DAY_CYCLE_ANCHORS[i + 1]
    if (m >= a.minute && m <= b.minute) {
      const t = (m - a.minute) / (b.minute - a.minute)
      return { phase: phaseAt(m), progress: m / DAY_MINUTES, sky: lerpSky(a.sky, b.sky, t) }
    }
  }
  const last = DAY_CYCLE_ANCHORS[DAY_CYCLE_ANCHORS.length - 1]
  return { phase: phaseAt(m), progress: m / DAY_MINUTES, sky: { ...last.sky } }
}

const partsFormatters = new Map<string, Intl.DateTimeFormat>()

function getParts(date: Date, timeZone: string): { hour: number; minute: number } {
  let fmt = partsFormatters.get(timeZone)
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
    partsFormatters.set(timeZone, fmt)
  }
  const parts = fmt.formatToParts(date)
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0')
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0')
  return { hour, minute }
}

/** 给定时刻在指定时区内的当日分钟数（默认固定 Asia/Shanghai） */
export function minutesOfDay(date: Date, timeZone = 'Asia/Shanghai'): number {
  const { hour, minute } = getParts(date, timeZone)
  return hour * 60 + minute
}

/** 真实时间昼夜采样（默认 Asia/Shanghai） */
export function sampleDayCycle(date: Date = new Date(), timeZone = 'Asia/Shanghai'): DayCycleSample {
  return interpolateAt(minutesOfDay(date, timeZone))
}

/** 合成底色：base 依次叠加 glowA / glowB / horizon 的最大 alpha（用于对比度验算） */
export function compositeBackground(sky: DaySky): Rgb {
  const out: Rgb = [sky.base[0], sky.base[1], sky.base[2]]
  const layers: Array<[Rgb, number]> = [
    [sky.glowA, sky.glowAAlpha],
    [sky.glowB, sky.glowBAlpha],
    [sky.horizon, sky.horizonAlpha],
  ]
  for (const [color, alpha] of layers) {
    for (let i = 0; i < 3; i++) out[i] = out[i] * (1 - alpha) + color[i] * alpha
  }
  return out.map((v) => Math.round(v)) as Rgb
}

function channelLuminance(c: number): number {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

export function relativeLuminance(rgb: Rgb): number {
  return 0.2126 * channelLuminance(rgb[0]) + 0.7152 * channelLuminance(rgb[1]) + 0.0722 * channelLuminance(rgb[2])
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const hi = Math.max(la, lb)
  const lo = Math.min(la, lb)
  return (hi + 0.05) / (lo + 0.05)
}

const rgbCss = (c: Rgb, alpha = 1): string => {
  const [r, g, b] = c.map((v) => Math.round(v))
  return alpha >= 1 ? 'rgb(' + r + ' ' + g + ' ' + b + ')' : 'rgb(' + r + ' ' + g + ' ' + b + ' / ' + alpha.toFixed(3) + ')'
}

export interface DayCycleStyles {
  base: string
  glowA: string
  glowB: string
  horizon: string
}

/** 组件内联样式（所有 rgb( 字面量只在此工具文件内生成，.vue 不出现硬编码色值） */
export function buildDayCycleStyles(sky: DaySky): DayCycleStyles {
  return {
    base: rgbCss(sky.base),
    glowA: 'radial-gradient(60% 50% at 12% 8%, ' + rgbCss(sky.glowA, sky.glowAAlpha) + ', transparent 70%)',
    glowB: 'radial-gradient(55% 45% at 88% 0%, ' + rgbCss(sky.glowB, sky.glowBAlpha) + ', transparent 70%)',
    horizon: 'radial-gradient(80% 40% at 50% 100%, ' + rgbCss(sky.horizon, sky.horizonAlpha) + ', transparent 70%)',
  }
}

/** 写进 body 的 CSS 变量：按时段微调星尘与亮星层（tokens.css 挂载区读取） */
export function buildDayCycleBodyStyle(sky: DaySky): string {
  const dot = Math.max(0, Math.min(1, sky.dotOpacity)).toFixed(3)
  const star = Math.max(0, Math.min(1, sky.starOpacity)).toFixed(3)
  return '--pattern-dot-opacity: ' + dot + '; --pattern-sparkle-opacity: ' + star + ';'
}
