// 真实时间昼夜循环（T3，DESIGN_SYSTEM §2.12；苔绿窗台 PHASES 四时段，去窗台元素）
// 纯函数，不依赖 DOM；时区固定 Asia/Shanghai（测试可传入其他时区对比）。
// 9 个锚点 0/300/390/480/720/960/1080/1140/1440 闭合；颜色与数值按相邻锚点线性插值。
// 所有 rgb( 字符串只在本工具文件生成，.vue 不出现颜色字面量。

export type Rgb = [number, number, number]
export type DayPhase = 'night' | 'dawn' | 'day' | 'dusk'

/** 苔绿窗台 PHASES 色板（29 键已去窗框/窗台键，保留 27 键） */
export interface DaySky {
  bg1: Rgb
  bg2: Rgb
  bg3: Rgb
  ink: Rgb
  soft: Rgb
  faint: Rgb
  acc: Rgb
  on: Rgb
  card: Rgb
  bd: Rgb
  orb: Rgb
  sunC: Rgb
  raysC: Rgb
  moteC: Rgb
  leafC: Rgb
  orbOp: number
  orbX: number
  orbY: number
  sunOp: number
  sunX: number
  sunY: number
  raysOp: number
  starOp: number
  moteOp: number
  vgOp: number
  dappleOp: number
  leafOp: number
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

export const PHASES: Readonly<Record<DayPhase, DaySky>> = {
  night: {
    bg1: [16, 22, 15] as Rgb,
    bg2: [11, 16, 10] as Rgb,
    bg3: [22, 33, 23] as Rgb,
    ink: [232, 239, 225] as Rgb,
    soft: [180, 194, 167] as Rgb,
    faint: [138, 154, 125] as Rgb,
    acc: [169, 201, 127] as Rgb,
    on: [19, 26, 14] as Rgb,
    card: [28, 38, 25] as Rgb,
    bd: [46, 59, 40] as Rgb,
    orb: [227, 235, 203] as Rgb,
    sunC: [227, 235, 203] as Rgb,
    raysC: [169, 201, 127] as Rgb,
    moteC: [216, 231, 190] as Rgb,
    leafC: [10, 18, 11] as Rgb,
    orbOp: 0.1,
    orbX: 76,
    orbY: 12,
    sunOp: 1,
    sunX: 76,
    sunY: 14,
    raysOp: 0,
    starOp: 0.6,
    moteOp: 0.3,
    vgOp: 0.3,
    dappleOp: 0.1,
    leafOp: 0.8,
  },
  dawn: {
    bg1: [238, 242, 226] as Rgb,
    bg2: [227, 236, 212] as Rgb,
    bg3: [247, 239, 220] as Rgb,
    ink: [31, 40, 24] as Rgb,
    soft: [65, 82, 58] as Rgb,
    faint: [76, 93, 69] as Rgb,
    acc: [59, 107, 44] as Rgb,
    on: [245, 251, 239] as Rgb,
    card: [248, 252, 241] as Rgb,
    bd: [203, 217, 188] as Rgb,
    orb: [255, 225, 168] as Rgb,
    sunC: [255, 227, 166] as Rgb,
    raysC: [255, 233, 190] as Rgb,
    moteC: [255, 233, 184] as Rgb,
    leafC: [47, 74, 42] as Rgb,
    orbOp: 0.42,
    orbX: 18,
    orbY: 72,
    sunOp: 0.9,
    sunX: 20,
    sunY: 70,
    raysOp: 0.42,
    starOp: 0,
    moteOp: 0.5,
    vgOp: 0.05,
    dappleOp: 0.45,
    leafOp: 0.5,
  },
  day: {
    bg1: [244, 247, 236] as Rgb,
    bg2: [230, 239, 216] as Rgb,
    bg3: [250, 252, 238] as Rgb,
    ink: [29, 37, 22] as Rgb,
    soft: [62, 79, 55] as Rgb,
    faint: [76, 93, 69] as Rgb,
    acc: [57, 106, 40] as Rgb,
    on: [246, 251, 239] as Rgb,
    card: [251, 254, 246] as Rgb,
    bd: [208, 221, 193] as Rgb,
    orb: [255, 233, 166] as Rgb,
    sunC: [255, 232, 154] as Rgb,
    raysC: [255, 243, 204] as Rgb,
    moteC: [255, 243, 200] as Rgb,
    leafC: [44, 74, 38] as Rgb,
    orbOp: 0.42,
    orbX: 64,
    orbY: 10,
    sunOp: 1,
    sunX: 64,
    sunY: 14,
    raysOp: 0.5,
    starOp: 0,
    moteOp: 0.55,
    vgOp: 0.04,
    dappleOp: 0.5,
    leafOp: 0.62,
  },
  dusk: {
    bg1: [242, 234, 214] as Rgb,
    bg2: [239, 224, 188] as Rgb,
    bg3: [248, 236, 210] as Rgb,
    ink: [36, 35, 24] as Rgb,
    soft: [76, 71, 51] as Rgb,
    faint: [95, 88, 63] as Rgb,
    acc: [106, 84, 24] as Rgb,
    on: [255, 249, 232] as Rgb,
    card: [252, 248, 236] as Rgb,
    bd: [218, 205, 169] as Rgb,
    orb: [255, 182, 114] as Rgb,
    sunC: [255, 178, 100] as Rgb,
    raysC: [255, 217, 166] as Rgb,
    moteC: [255, 216, 160] as Rgb,
    leafC: [58, 68, 36] as Rgb,
    orbOp: 0.5,
    orbX: 80,
    orbY: 66,
    sunOp: 0.95,
    sunX: 80,
    sunY: 70,
    raysOp: 0.42,
    starOp: 0,
    moteOp: 0.55,
    vgOp: 0.08,
    dappleOp: 0.44,
    leafOp: 0.55,
  },
}

/** 9 个时间锚点：0=night，300=night→dawn 过渡起点，390=dawn，480=day，720=day，960=dusk，1080=dusk，1140=night，1440=night */
export const DAY_CYCLE_ANCHORS: readonly DayCycleAnchor[] = [
  { minute: 0, sky: PHASES.night },
  { minute: 300, sky: PHASES.night },
  { minute: 390, sky: PHASES.dawn },
  { minute: 480, sky: PHASES.day },
  { minute: 720, sky: PHASES.day },
  { minute: 960, sky: PHASES.dusk },
  { minute: 1080, sky: PHASES.dusk },
  { minute: 1140, sky: PHASES.night },
  { minute: 1440, sky: PHASES.night },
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

/** 色板在深/浅主题切换处取阶跃（避免黑白文字同色插值导致对比度塌陷），其余数值连续插值 */
function lerpSky(a: DaySky, b: DaySky, t: number): DaySky {
  const aDark = a.bg1[0] < 60
  const bDark = b.bg1[0] < 60
  const tc = aDark === bDark ? t : (t < 0.5 ? 0 : 1)
  const sky = {} as DaySky
  for (const k of ["bg1","bg2","bg3","ink","soft","faint","acc","on","card","bd","orb","sunC","raysC","moteC","leafC"] as const) sky[k] = lerpRgb(a[k], b[k], tc)
  for (const k of ["orbOp","orbX","orbY","sunOp","sunX","sunY","raysOp","starOp","moteOp","vgOp","dappleOp","leafOp"] as const) sky[k] = lerp(a[k], b[k], tc)
  return sky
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

/** 合成底色：bg1 依次叠 orb 最大 alpha（保守验算） */
export function compositeBackground(sky: DaySky): Rgb {
  const out: Rgb = [sky.bg1[0], sky.bg1[1], sky.bg1[2]]
  const alpha = Math.max(0, Math.min(1, sky.orbOp))
  for (let i = 0; i < 3; i++) out[i] = out[i] * (1 - alpha) + sky.orb[i] * alpha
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

/** 柔光束：从日轮位置向外的锥形渐变（每条窄束用近透明边过渡，再叠 blur，避免硬边斜条纹） */
function buildSunRays(sky: DaySky): string {
  const beams: Array<[number, number, number]> = [
    [126, 9, 0.55], [148, 6, 0.34], [170, 10, 0.5], [194, 5, 0.3],
    [214, 8, 0.4], [238, 6, 0.26], [258, 7, 0.2],
  ]
  const stops: string[] = ['transparent 0deg']
  for (const [center, half, alpha] of beams) {
    const a = center - half
    const b = center + half
    stops.push('transparent ' + (a - 4).toFixed(1) + 'deg')
    stops.push(rgbCss(sky.raysC, alpha) + ' ' + a.toFixed(1) + 'deg ' + b.toFixed(1) + 'deg')
    stops.push('transparent ' + (b + 4).toFixed(1) + 'deg')
  }
  stops.push('transparent 360deg')
  return 'conic-gradient(from 0deg at ' + pct(sky.sunX) + ' ' + pct(sky.sunY) + ', ' + stops.join(', ') + ')'
}

export interface DayCycleStyles {
  base: string
  orb: string
  sunRays: string
  sun: string
  leaf: string
  vignette: string
}

/** 背景层内联样式（所有 rgb( 字面量只在此工具文件生成，.vue 不出现硬编码色值） */
export function buildDayCycleStyles(sky: DaySky): DayCycleStyles {
  return {
    base: 'linear-gradient(158deg, ' + rgbCss(sky.bg3) + ', ' + rgbCss(sky.bg1) + ' 48%, ' + rgbCss(sky.bg2) + ')',
    orb: 'radial-gradient(circle, ' + rgbCss(sky.orb) + ' 0%, transparent 62%)',
    sunRays: buildSunRays(sky),
    sun: 'radial-gradient(circle at 42% 42%, ' + rgbCss([255, 255, 255], 0.92) + ' 0%, ' + rgbCss(sky.sunC) + ' 44%, transparent 74%)',
    leaf: rgbCss(sky.leafC),
    vignette: 'radial-gradient(120% 95% at 50% 42%, transparent 54%, ' + rgbCss([12, 30, 14], sky.vgOp) + ' 100%)',
  }
}

const pct = (v: number): string => v.toFixed(2).replace(/\.00$/, '') + '%'
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v))

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))]
}

const triplet = (c: Rgb): string => c.map((v) => Math.round(v)).join(' ')

/** 写进 body 的完整时段 CSS 变量串；--color-* 写 RGB 三元组供 tailwind rgb(var()/<alpha>) 使用；昼夜驱动的星尘点阵/星点透明度也由此下发 */
export function buildDayCycleBodyStyle(sky: DaySky): string {
  const hover = mixRgb(sky.acc, [255, 255, 255], 0.14)
  const strong = mixRgb(sky.bd, sky.acc, 0.65)
  const accentSoft = mixRgb(sky.card, sky.acc, 0.16)
  const dot = clamp01(0.35 - sky.starOp * 0.35)
  const star = clamp01(sky.starOp)
  const nightPalette = sky.bg1[0] < 60
  const pairs: Array<[string, string]> = [
    ['--color-paper', triplet(sky.bg1)],
    ['--color-surface', triplet(sky.card)],
    ['--color-surface-muted', triplet(sky.bg2)],
    ['--color-ink', triplet(sky.ink)],
    ['--color-ink-soft', triplet(sky.soft)],
    ['--color-ink-faint', triplet(sky.faint)],
    ['--color-accent', triplet(sky.acc)],
    ['--color-accent-hover', triplet(hover)],
    ['--color-accent-soft', triplet(accentSoft)],
    ['--color-on-accent', triplet(sky.on)],
    ['--color-border', triplet(sky.bd)],
    ['--color-border-strong', triplet(strong)],
    ['--color-input-bg', triplet(sky.card)],
    ['--color-overlay', triplet(sky.ink)],
    ['--color-skeleton', triplet(sky.bg2)],
    ['--color-on-cta', triplet(sky.on)],
    ['--color-danger', nightPalette ? '248 138 122' : '176 61 45'],
    ['--color-coral-text', nightPalette ? '242 160 120' : '140 78 30'],
    ['--bg1', rgbCss(sky.bg1)],
    ['--bg2', rgbCss(sky.bg2)],
    ['--bg3', rgbCss(sky.bg3)],
    ['--orb', rgbCss(sky.orb)],
    ['--orbOp', String(sky.orbOp)],
    ['--orbX', pct(sky.orbX)],
    ['--orbY', pct(sky.orbY)],
    ['--sunOp', String(sky.sunOp)],
    ['--sunX', pct(sky.sunX)],
    ['--sunY', pct(sky.sunY)],
    ['--sunC', rgbCss(sky.sunC)],
    ['--raysOp', String(sky.raysOp)],
    ['--raysC', rgbCss(sky.raysC)],
    ['--starOp', String(star)],
    ['--moteC', rgbCss(sky.moteC)],
    ['--moteOp', String(sky.moteOp)],
    ['--vgOp', String(sky.vgOp)],
    ['--dappleOp', String(sky.dappleOp)],
    ['--leafOp', String(sky.leafOp)],
    ['--leafC', rgbCss(sky.leafC)],
    ['--pattern-dot-opacity', dot.toFixed(3)],
    ['--pattern-sparkle-opacity', star.toFixed(3)],
  ]
  return pairs.map(([k, v]) => k + ': ' + v + ';').join(' ')
}
