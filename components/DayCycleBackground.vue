<script setup lang="ts">
// U3 真实时间昼夜循环背景（DESIGN_SYSTEM v2.10 §2.12）
// 纯装饰层：fixed z-0，位于内容层(z-10)与星尘层(z-1)之间；aria-hidden + pointer-events-none，对读屏、焦点、滚动零影响。
// SSR 首屏：useState('day-cycle-now') 由服务端写入并随 payload 下发，客户端首帧复用同一时间戳，DOM 与内联 style 完全一致。
// onMounted 后立即按客户端真实时间校准一次，之后每 60s 校准；onBeforeUnmount 清理定时器。
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { buildDayCycleBodyStyle, buildDayCycleStyles, sampleDayCycle } from '~/utils/day-cycle'

const TIME_ZONE = 'Asia/Shanghai'

const now = useState<number>('day-cycle-now', () => Date.now())
const sample = computed(() => sampleDayCycle(new Date(now.value), TIME_ZONE))
const styles = computed(() => buildDayCycleStyles(sample.value.sky))

// body 上的 CSS 变量（--pattern-dot-opacity / --pattern-sparkle-opacity）随 SSR 输出并在客户端响应式更新
useHead(() => ({
  bodyAttrs: {
    style: buildDayCycleBodyStyle(sample.value.sky),
  },
}))

// 星云漂移周期按 driftSpeed（60–90s）驱动，三个阶段错开相位
const driftStyle = computed<Record<string, string>>(() => {
  const d = sample.value.sky.driftSpeed
  return {
    '--drift-a': d.toFixed(1) + 's',
    '--drift-b': (d * 1.15).toFixed(1) + 's',
    '--drift-c': (d * 1.3).toFixed(1) + 's',
  }
})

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
  <div
    class="day-cycle"
    :class="'day-cycle--' + sample.phase"
    :style="driftStyle"
    aria-hidden="true"
  >
    <div class="day-cycle__base" :style="{ backgroundColor: styles.base }" />

    <div class="day-cycle__drift day-cycle__drift--a">
      <div class="day-cycle__glow" :style="{ backgroundImage: styles.glowA }" />
    </div>
    <div class="day-cycle__drift day-cycle__drift--b">
      <div class="day-cycle__glow" :style="{ backgroundImage: styles.glowB }" />
    </div>
    <div class="day-cycle__drift day-cycle__drift--c">
      <div class="day-cycle__horizon" :style="{ backgroundImage: styles.horizon }" />
    </div>
  </div>
</template>

<style scoped>
.day-cycle {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
}

.day-cycle__base,
.day-cycle__drift {
  position: absolute;
  inset: 0;
}

.day-cycle__base {
  transition: background-color 1.8s ease;
}

.day-cycle__drift {
  inset: -12%;
  will-change: transform, opacity;
  animation-duration: var(--drift-a, 80s);
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  animation-direction: alternate;
}

.day-cycle__drift--a {
  animation-name: day-cycle-drift-a;
}

.day-cycle__drift--b {
  animation-name: day-cycle-drift-b;
  animation-duration: var(--drift-b, 92s);
  animation-delay: -18s;
}

.day-cycle__drift--c {
  animation-name: day-cycle-drift-c;
  animation-duration: var(--drift-c, 104s);
  animation-delay: -31s;
}

.day-cycle__glow,
.day-cycle__horizon {
  position: absolute;
  inset: 0;
  transition: opacity 1.8s ease;
}

@keyframes day-cycle-drift-a {
  from {
    transform: translate3d(-2%, -1%, 0) scale(1);
    opacity: 0.92;
  }
  to {
    transform: translate3d(2%, 1.5%, 0) scale(1.06);
    opacity: 1;
  }
}

@keyframes day-cycle-drift-b {
  from {
    transform: translate3d(1.5%, 0, 0) scale(1.04);
    opacity: 1;
  }
  to {
    transform: translate3d(-1.5%, 2%, 0) scale(1);
    opacity: 0.9;
  }
}

@keyframes day-cycle-drift-c {
  from {
    transform: translate3d(0, 1%, 0) scale(1.02);
    opacity: 0.95;
  }
  to {
    transform: translate3d(0, -1.5%, 0) scale(1.07);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .day-cycle__drift {
    animation: none;
  }

  .day-cycle__base,
  .day-cycle__glow,
  .day-cycle__horizon {
    transition: none;
  }
}
</style>
