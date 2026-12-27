<script setup lang="ts">
// 首页字标（IA v3）：品牌字标（h1，纯文字，无 emoji 装饰）
// 组件名按 R4 任务书 Home* 约定（对应 DESIGN_SYSTEM §7.2 的 HeroWordmark 条目）
import { BRAND_NAME } from '~/constants/site-config'
</script>

<template>
  <h1
    tabindex="-1"
    class="flex flex-wrap items-center justify-center gap-2 font-sans text-display font-bold tracking-tight text-ink focus:outline-none"
  >
    <span>{{ BRAND_NAME }}</span>
  </h1>
</template>
