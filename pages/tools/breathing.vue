<script setup lang="ts">
// 4-7-8 呼吸（v5 D-043）：独立工具页；数据存本机 localStorage（键 dsh_tools:{userId|guest}:breathing）
import { BRAND_NAME } from '~/constants/site-config'
import { useToolStore } from '~/composables/useToolStore'

const BREATH_PHASES = [
  { key: 'inhale', label: '吸气', seconds: 4 },
  { key: 'hold', label: '屏息', seconds: 7 },
  { key: 'exhale', label: '呼气', seconds: 8 },
] as const

const { state: breathState } = useToolStore<{ cycles: number; running: boolean }>('breathing', () => ({ cycles: 0, running: false }))
const breathRunning = computed(() => breathState.value.running)
const breathPhase = ref(0)
const breathLeft = ref<number>(BREATH_PHASES[0].seconds)
const breathCycles = computed(() => breathState.value.cycles)

function startBreath() {
  breathState.value.running = true
  breathPhase.value = 0
  breathLeft.value = BREATH_PHASES[0].seconds
}
function stopBreath() { breathState.value.running = false }

let timer: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  timer = setInterval(() => {
    if (!breathState.value.running) return
    breathLeft.value -= 1
    if (breathLeft.value > 0) return
    const nextPhase = breathPhase.value + 1
    if (nextPhase >= BREATH_PHASES.length) {
      breathState.value.cycles += 1
      breathPhase.value = 0
      breathLeft.value = BREATH_PHASES[0].seconds
    } else {
      breathPhase.value = nextPhase
      breathLeft.value = BREATH_PHASES[nextPhase].seconds
    }
  }, 1000)
})
onBeforeUnmount(() => { if (timer) clearInterval(timer) })

useHead({ title: computed(() => '4-7-8 呼吸 · 工具 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <p class="text-small text-ink-soft">
      <NuxtLink to="/tools" class="inline-flex items-center gap-1 text-accent hover:text-accent-hover focus-visible:outline-none focus-visible:shadow-focus">
        <BaseIcon name="arrow-left" size="sm" aria-hidden="true" /> 返回工具
      </NuxtLink>
    </p>
    <header class="py-2 lg:py-4">
      <h1 class="font-serif text-h1 text-ink">4-7-8 呼吸</h1>
      <p class="mt-2 text-body text-ink-soft">吸气 4 秒 → 屏息 7 秒 → 呼气 8 秒，循环 4 次帮助放松。</p>
    </header>
    <BaseSection title="呼吸练习" heading-id="tools-breath-heading">
      <div class="flex flex-col items-center gap-3 rounded-md border border-border py-8">
        <p class="text-h2 text-ink" aria-live="polite">
          {{ breathRunning ? BREATH_PHASES[breathPhase]?.label : '准备' }}
        </p>
        <p class="tabular text-h3 text-ink-soft">{{ breathLeft }} 秒</p>
        <p class="text-caption text-ink-faint">已完成 {{ breathCycles }} 轮</p>
        <div class="flex gap-2">
          <BaseButton v-if="!breathRunning" variant="primary" size="sm" @click="startBreath">开始</BaseButton>
          <BaseButton v-else variant="secondary" size="sm" @click="stopBreath">暂停</BaseButton>
        </div>
      </div>
    </BaseSection>
  </BaseContainer>
</template>
