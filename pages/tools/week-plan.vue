<script setup lang="ts">
// 周计划（v5 D-043）：独立工具页；数据存本机 localStorage（键 dsh_tools:{userId|guest}:week）
import { BRAND_NAME } from '~/constants/site-config'
import { WEEK_DAYS, useToolStore, type WeekPlanDay } from '~/composables/useToolStore'

function emptyWeek(): WeekPlanDay[] {
  return WEEK_DAYS.map((day) => ({ day, items: [] }))
}

const { state: weekPlan } = useToolStore<WeekPlanDay[]>('week', emptyWeek)
const newWeekItem = ref<Record<string, string>>({})

function addWeekItem(day: string) {
  const text = (newWeekItem.value[day] ?? '').trim()
  if (!text) return
  const target = weekPlan.value.find((d) => d.day === day)
  if (!target) return
  target.items.push(text)
  newWeekItem.value = { ...newWeekItem.value, [day]: '' }
}
function removeWeekItem(day: string, index: number) {
  const target = weekPlan.value.find((d) => d.day === day)
  if (target) target.items.splice(index, 1)
}

useHead({ title: computed(() => '周计划 · 工具 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <p class="text-small text-ink-soft">
      <NuxtLink to="/tools" class="inline-flex items-center gap-1 text-accent hover:text-accent-hover focus-visible:outline-none focus-visible:shadow-focus">
        <BaseIcon name="arrow-left" size="sm" aria-hidden="true" /> 返回工具
      </NuxtLink>
    </p>
    <header class="py-2 lg:py-4">
      <h1 class="font-serif text-h1 text-ink">周计划</h1>
      <p class="mt-2 text-body text-ink-soft">按周一至周日安排一周的学习节奏。</p>
    </header>
    <BaseSection title="本周安排" heading-id="tools-week-heading">
      <div class="space-y-3">
        <div v-for="day in weekPlan" :key="day.day" class="rounded-md border border-border p-2">
          <p class="text-small font-medium text-ink">{{ day.day }}</p>
          <ul v-if="day.items.length" class="mt-1 space-y-1">
            <li v-for="(text, index) in day.items" :key="day.day + '-' + index" class="flex items-center gap-2 text-small text-ink-soft">
              <span class="flex-1">{{ text }}</span>
              <BaseButton variant="ghost" size="sm" @click="removeWeekItem(day.day, index)">删除</BaseButton>
            </li>
          </ul>
          <form class="mt-2 flex gap-2" @submit.prevent="addWeekItem(day.day)">
            <input
              v-model="newWeekItem[day.day]"
              type="text"
              :aria-label="day.day + ' 计划'"
              class="min-w-0 flex-1 rounded-md border border-border-strong bg-input-bg px-2 py-1 text-small text-ink"
              placeholder="添加计划"
            >
            <BaseButton variant="secondary" size="sm" type="submit">添加</BaseButton>
          </form>
        </div>
      </div>
    </BaseSection>
  </BaseContainer>
</template>
