<script setup lang="ts">
// 首页（IA v3.2 / D-041 / v5 D-043）：只留一屏落地 Hero（v5 D-043 单屏），固定一屏高度、纵向零滚动
// 站点配置由布局层 useSiteConfig 共享（同一 key，不重复请求）
import { computeCountdownDays } from '~/utils/countdown'

const config = useSiteConfig()
const user = useAuthUser()

const loggedIn = computed(() => !!user.value)

// ── 随机 slogan（阶段 14 方案原样保留）──────────────────────
const slogans = useHeroSlogans()
// SSR 首屏固定 slogans[0]（server/client 首帧一致，无 hydration mismatch）；随机切换只在客户端 onMounted 后
const sloganIndex = ref(0)
const sloganFading = ref(false)
const activeSlogan = computed(() => slogans.value[sloganIndex.value] ?? slogans.value[0] ?? config.value['site.slogan'] ?? '')

let fadeTimer: ReturnType<typeof setTimeout> | null = null
function showSlogan(next: number) {
  if (next === sloganIndex.value) return
  const reduce = typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduce) {
    sloganIndex.value = next
    return
  }
  // 轻量 opacity 过渡：先淡出，再换文案淡入（reduce 下跳过过渡直接切换）
  sloganFading.value = true
  fadeTimer = setTimeout(() => {
    sloganIndex.value = next
    sloganFading.value = false
  }, 150)
}

onMounted(() => {
  const list = slogans.value
  if (list.length < 2) return
  // Math.random 只在客户端调用；保证与 SSR 首屏（索引 0）不同，切换一定可见
  let next = Math.floor(Math.random() * list.length)
  if (next === 0) next = 1 + Math.floor(Math.random() * (list.length - 1))
  showSlogan(next)
})

onBeforeUnmount(() => {
  if (fadeTimer) clearTimeout(fadeTimer)
})

// ── 距考研天数（site_config['home.countdown.date']，东八区日历日，见 utils/countdown.ts）──
// 用 useState 把 SSR 算出的天数带进 payload，客户端首帧直接复用，避免跨日边界不一致
const countdownDays = useState<number | null>('home-countdown-days', () => computeCountdownDays(config.value['home.countdown.date']))

useHead({ title: computed(() => `首页 · ${config.value['site.title']}`) })
</script>

<template>
  <BaseContainer>
    <div class="home-deck">
      <HomeHero
        :slogan="activeSlogan"
        :slogan-fading="sloganFading"
        :logged-in="loggedIn"
        :countdown-days="countdownDays"
      />
    </div>
  </BaseContainer>
</template>
