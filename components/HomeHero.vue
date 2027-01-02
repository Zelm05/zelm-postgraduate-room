<script setup lang="ts">
// 首页第一屏落地 Hero（IA v3.2 / D-041）：倒计时胶囊 + 字标 + 定位副标题 + 随机 slogan + 双 CTA
// v6 D-044：主 CTA「立即体验」去生活记录（未登录先弹登录，redirect=/study-room/life）；「逛逛公共空间」去 /community
import { ROUTES } from '~/constants/routes'
import { openAuthDialog } from '~/composables/useAuthDialog'

withDefaults(defineProps<{
  slogan?: string
  sloganFading?: boolean
  loggedIn?: boolean
  countdownDays?: number | null
}>(), {
  slogan: '',
  sloganFading: false,
  loggedIn: false,
  countdownDays: null,
})

function openLogin() {
  openAuthDialog('login', ROUTES.life)
}
</script>

<template>
  <section class="flex flex-col items-center py-6 text-center lg:py-8" aria-label="首页主屏">
    <p
      v-if="countdownDays !== null"
      class="inline-flex items-center gap-2 rounded-pill border border-border bg-surface px-4 py-1 text-small text-ink-soft shadow-sm"
    >
      <BaseIcon name="clock" size="sm" class="text-accent" />
      <span class="tabular">距考研 <span class="font-semibold text-accent">{{ countdownDays }}</span> 天</span>
    </p>

    <HomeWordmark class="mt-6" />

    <p class="mt-4 text-body text-ink-soft text-balance">考研交友学习社区 <span aria-hidden="true" class="text-accent">|</span> <span class="text-accent">陪伴</span> <span aria-hidden="true" class="text-accent">·</span> <span class="text-accent">分享</span> <span aria-hidden="true" class="text-accent">·</span> <span class="text-accent">一起上岸</span></p>

    <p
      v-if="slogan"
      class="mt-3 max-w-prose text-small text-ink-faint text-pretty transition-opacity motion-reduce:transition-none"
      :class="sloganFading ? 'opacity-0' : 'opacity-100'"
    >
      {{ slogan }}
    </p>

    <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
      <BaseButton v-if="loggedIn" variant="cta" :to="ROUTES.life">
        立即体验
      </BaseButton>
      <BaseButton v-else variant="cta" @click="openLogin">
        立即体验
      </BaseButton>
      <BaseButton variant="secondary" :to="ROUTES.community">
        逛逛公共空间
      </BaseButton>
    </div>
  </section>
</template>
