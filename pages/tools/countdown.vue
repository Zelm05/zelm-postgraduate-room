<script setup lang="ts">
// 考研倒计时卡（v5 D-043）：独立工具页；默认目标日期读 site_config['home.countdown.date']（缺省 2027-12-18）
// 用户可改日期并保存本机 localStorage（键 dsh_tools:{userId|guest}:countdown）
import { BRAND_NAME } from '~/constants/site-config'
import { computeCountdownDays, isValidCountdownDate } from '~/utils/countdown'
import { useToolStore, type CountdownConfig } from '~/composables/useToolStore'

const config = useSiteConfig()
const defaultTarget = computed(() => config.value['home.countdown.date'] || '2027-12-18')
const { state: countdownConfig } = useToolStore<CountdownConfig>('countdown', () => ({ target: defaultTarget.value || '2027-12-18' }))

const countdownTarget = computed({
  get: () => countdownConfig.value.target || defaultTarget.value,
  set: (value: string) => { countdownConfig.value.target = value || defaultTarget.value },
})

// 与首页共用 utils/countdown.ts 的东八区日历日算法（m14200 D4），同一时刻输出一致
const countdownDays = computed<number | null>(() => computeCountdownDays(countdownTarget.value))
const countdownInvalid = computed(() => !isValidCountdownDate(countdownTarget.value))

useHead({ title: computed(() => '考研倒计时卡 · 工具 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <p class="text-small text-ink-soft">
      <NuxtLink to="/tools" class="inline-flex items-center gap-1 text-accent hover:text-accent-hover focus-visible:outline-none focus-visible:shadow-focus">
        <BaseIcon name="arrow-left" size="sm" aria-hidden="true" /> 返回工具
      </NuxtLink>
    </p>
    <header class="py-2 lg:py-4">
      <h1 class="font-serif text-h1 text-ink">考研倒计时卡</h1>
      <p class="mt-2 text-body text-ink-soft">距目标日期还有多少天，一眼可见。</p>
    </header>
    <BaseSection title="倒计时" heading-id="tools-countdown-heading">
      <div class="rounded-md border border-border p-4">
        <label class="text-small text-ink-soft">
          目标日期
          <input v-model="countdownTarget" type="date" class="mt-1 block rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink">
        </label>
        <p class="mt-4 text-h2 text-ink tabular">
          <template v-if="countdownDays !== null">
            距 {{ countdownTarget }} 还有 <strong class="text-accent">{{ countdownDays }}</strong> 天
          </template>
          <template v-else-if="countdownInvalid">日期格式不正确</template>
          <template v-else>目标日期已过</template>
        </p>
      </div>
    </BaseSection>
  </BaseContainer>
</template>
