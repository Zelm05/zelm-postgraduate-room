<script setup lang="ts">
// T3 真实时间昼夜循环背景（苔绿窗台版，去窗台元素；DESIGN_SYSTEM §2.12）
// 纯装饰层：fixed z-0，位于内容层(z-10)与星尘层(z-1)之前；aria-hidden + pointer-events-none。
// SSR 首屏 useState('day-cycle-now') 随 payload 下发，客户端首帧复用、onMounted 校准并每 60s 更新。
// 所有色彩字符串由 utils/day-cycle.ts 生成，本文件只写 var(...) 与纯结构，无颜色字面量。
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { buildDayCycleBodyStyle, buildDayCycleStyles, sampleDayCycle } from '~/utils/day-cycle'

const TIME_ZONE = 'Asia/Shanghai'

const now = useState<number>('day-cycle-now', () => Date.now())
const sample = computed(() => sampleDayCycle(new Date(now.value), TIME_ZONE))
const styles = computed(() => buildDayCycleStyles(sample.value.sky))
const bodyStyle = computed(() => buildDayCycleBodyStyle(sample.value.sky))

useHead(() => ({
  bodyAttrs: {
    style: bodyStyle.value,
    'data-phase': sample.value.phase,
  },
}))

let timer: ReturnType<typeof setInterval> | null = null

function syncNow() {
  now.value = Date.now()
}

onMounted(() => {
  syncNow()
  timer = setInterval(syncNow, 60_000)
})

onBeforeUnmount(() => {
  if (timer !== null) {
    clearInterval(timer)
    timer = null
  }
})
</script>

<template>
  <div class="moss-bg" aria-hidden="true">
    <div class="moss-bg__base" :style="{ backgroundImage: styles.base }" />
    <div class="moss-bg__orb" :style="{ backgroundImage: styles.orb }" />
    <div class="moss-bg__rays" :style="{ backgroundImage: styles.sunRays }" />
    <div class="moss-bg__sun" :style="{ backgroundImage: styles.sun }" />
    <div class="moss-bg__stars">
      <i v-for="n in 8" :key="n" :class="'moss-bg__star moss-bg__star--' + n" />
    </div>
    <div class="moss-bg__leaf moss-bg__leaf--a" :style="{ backgroundColor: styles.leaf }" />
    <div class="moss-bg__leaf moss-bg__leaf--b" :style="{ backgroundColor: styles.leaf }" />
    <div class="moss-bg__leaf moss-bg__leaf--c" :style="{ backgroundColor: styles.leaf }" />
    <div class="moss-bg__leaf moss-bg__leaf--d" :style="{ backgroundColor: styles.leaf }" />
    <div class="moss-bg__dapple">
      <i v-for="n in 3" :key="n" :class="'moss-bg__dapple-dot moss-bg__dapple-dot--' + n" />
    </div>
    <div class="moss-bg__motes">
      <i v-for="n in 8" :key="n" :class="'moss-bg__mote moss-bg__mote--' + n" />
    </div>
    <div class="moss-bg__vignette" :style="{ backgroundImage: styles.vignette }" />
  </div>
</template>

<style scoped>
.moss-bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
}

.moss-bg__base,
.moss-bg__orb,
.moss-bg__rays,
.moss-bg__sun,
.moss-bg__stars,
.moss-bg__leaf,
.moss-bg__dapple,
.moss-bg__motes,
.moss-bg__vignette {
  position: absolute;
}

.moss-bg__base {
  inset: 0;
  transition: background-image 1.6s ease;
}

.moss-bg__orb {
  width: 76vw;
  height: 76vw;
  left: var(--orbX);
  top: var(--orbY);
  transform: translate(-50%, -50%);
  border-radius: var(--radius-pill);
  opacity: var(--orbOp);
  filter: blur(16px);
  animation: moss-orb-pulse 15s ease-in-out infinite alternate;
  transition: left 2.4s ease, top 2.4s ease, opacity 1.6s ease, background-image 1.6s ease;
  will-change: transform;
}

.moss-bg__rays {
  inset: 0;
  opacity: var(--raysOp);
  -webkit-mask-image: radial-gradient(80vw 80vw at var(--sunX) var(--sunY), white 0%, transparent 92%);
  mask-image: radial-gradient(80vw 80vw at var(--sunX) var(--sunY), white 0%, transparent 92%);
  filter: blur(10px);
  animation: moss-rays-drift 30s ease-in-out infinite alternate;
  transition: opacity 1.6s ease, background-image 1.6s ease;
  will-change: transform;
}

.moss-bg__sun {
  width: 88px;
  height: 88px;
  left: var(--sunX);
  top: var(--sunY);
  margin: -44px 0 0 -44px;
  border-radius: var(--radius-pill);
  opacity: var(--sunOp);
  filter: blur(0.6px);
  animation: moss-sun-float 11s ease-in-out infinite alternate;
  transition: left 2.4s ease, top 2.4s ease, opacity 1.6s ease, background-image 1.6s ease;
  will-change: transform;
}

.moss-bg__stars,
.moss-bg__dapple,
.moss-bg__motes {
  inset: 0;
}

.moss-bg__stars i,
.moss-bg__dapple i,
.moss-bg__motes i {
  position: absolute;
  display: block;
}

.moss-bg__star {
  width: 2px;
  height: 2px;
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  opacity: var(--starOp);
  animation: moss-twinkle var(--star-d) ease-in-out infinite;
  animation-delay: var(--star-dl);
  transition: opacity 1.6s ease;
}
.moss-bg__star--1 { left: 11%; top: 7%; --star-d: 3s; --star-dl: 0s; }
.moss-bg__star--2 { left: 48%; top: 34%; --star-d: 4s; --star-dl: 0.4s; }
.moss-bg__star--3 { left: 85%; top: 13%; --star-d: 5s; --star-dl: 0.8s; }
.moss-bg__star--4 { left: 22%; top: 26%; --star-d: 6s; --star-dl: 1.2s; }
.moss-bg__star--5 { left: 70%; top: 20%; --star-d: 4s; --star-dl: 1.6s; }
.moss-bg__star--6 { left: 34%; top: 42%; --star-d: 5s; --star-dl: 2s; }
.moss-bg__star--7 { left: 92%; top: 38%; --star-d: 6s; --star-dl: 2.4s; }
.moss-bg__star--8 { left: 58%; top: 9%; --star-d: 3s; --star-dl: 2.8s; }

.moss-bg__leaf {
  border-radius: 0 100% 0 100%;
  filter: blur(9px);
  opacity: var(--leafOp);
  transform-origin: top center;
  transition: background-color 1.6s ease, opacity 1.6s ease;
  will-change: transform;
}
.moss-bg__leaf--a { width: 34vw; height: 60vh; left: -10vw; top: -14vh; animation: moss-sway 11s ease-in-out infinite alternate; }
.moss-bg__leaf--b { width: 26vw; height: 46vh; left: 6vw; top: -16vh; transform: rotate(24deg); animation: moss-sway 9s ease-in-out infinite alternate; animation-delay: -3s; }
.moss-bg__leaf--c { width: 30vw; height: 52vh; right: -12vw; top: -16vh; border-radius: 100% 0 100% 0; animation: moss-sway 13s ease-in-out infinite alternate; animation-delay: -5s; }
.moss-bg__leaf--d { width: 22vw; height: 40vh; right: 8vw; bottom: -16vh; border-radius: 100% 0 100% 0; animation: moss-sway 10s ease-in-out infinite alternate; animation-delay: -2s; }

.moss-bg__dapple-dot {
  width: calc(90px * var(--dapple-s));
  height: calc(46px * var(--dapple-s));
  border-radius: var(--radius-pill);
  background: radial-gradient(ellipse, var(--orb) 0%, transparent 68%);
  opacity: var(--dappleOp);
  filter: blur(16px);
  animation: moss-dapple var(--dapple-d) ease-in-out infinite alternate;
  animation-delay: var(--dapple-dl);
  transition: opacity 1.6s ease;
  will-change: transform;
}
.moss-bg__dapple-dot--1 { left: 60%; top: 58%; --dapple-s: 0.8; --dapple-d: 17s; --dapple-dl: -5s; }
.moss-bg__dapple-dot--2 { left: 74%; top: 66%; --dapple-s: 1.2; --dapple-d: 21s; --dapple-dl: -9s; }
.moss-bg__dapple-dot--3 { left: 42%; top: 64%; --dapple-s: 1; --dapple-d: 19s; --dapple-dl: -3s; }

.moss-bg__mote {
  width: 3px;
  height: 3px;
  border-radius: var(--radius-pill);
  background: var(--moteC);
  opacity: var(--moteOp);
  animation: moss-mote-float var(--mote-d) ease-in-out infinite alternate;
  animation-delay: var(--mote-dl);
  transition: background-color 1.6s ease, opacity 1.6s ease;
  will-change: transform;
}
.moss-bg__mote--1 { left: 12%; top: 52%; --mote-d: 14s; --mote-dl: 0s; }
.moss-bg__mote--2 { left: 28%; top: 70%; --mote-d: 17s; --mote-dl: -2.4s; }
.moss-bg__mote--3 { left: 44%; top: 40%; --mote-d: 15s; --mote-dl: -5.1s; }
.moss-bg__mote--4 { left: 58%; top: 62%; --mote-d: 18s; --mote-dl: -1.7s; }
.moss-bg__mote--5 { left: 72%; top: 46%; --mote-d: 16s; --mote-dl: -7.3s; }
.moss-bg__mote--6 { left: 86%; top: 58%; --mote-d: 13s; --mote-dl: -4.2s; }
.moss-bg__mote--7 { left: 64%; top: 78%; --mote-d: 20s; --mote-dl: -8.8s; }
.moss-bg__mote--8 { left: 36%; top: 54%; --mote-d: 16s; --mote-dl: -6s; }

.moss-bg__vignette {
  inset: 0;
  transition: background-image 1.6s ease;
}

@keyframes moss-sway { from { transform: rotate(-4deg); } to { transform: rotate(5deg); } }
@keyframes moss-dapple { from { transform: translate(0, 0) scale(1); } to { transform: translate(-3vw, -2vh) scale(1.12); } }
@keyframes moss-orb-pulse { from { transform: translate(-50%, -50%) scale(1); } to { transform: translate(-50%, -50%) scale(1.08); } }
@keyframes moss-rays-drift { from { transform: translateX(-2%) rotate(0deg); } to { transform: translateX(3%) rotate(1deg); } }
@keyframes moss-sun-float { from { transform: translateY(0); } to { transform: translateY(9px); } }
@keyframes moss-twinkle { 0%, 100% { opacity: calc(var(--starOp) * 0.18); } 50% { opacity: var(--starOp); } }
@keyframes moss-mote-float { from { transform: translate(0, 0); } to { transform: translate(2.2vw, -2.6vh); } }

@media (max-width: 768px) {
  .moss-bg__dapple, .moss-bg__rays { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .moss-bg *,
  .moss-bg *::before,
  .moss-bg *::after {
    animation: none !important;
    transition: none !important;
  }
  .moss-bg__dapple, .moss-bg__rays { animation: none; }
}
</style>
