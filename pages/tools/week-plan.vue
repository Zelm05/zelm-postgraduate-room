<script setup lang="ts">
// 周计划（v5 D-043）：独立工具页；数据存本机 localStorage（键 dsh_tools:{userId|guest}:week）
// F3（D-054）：兼容旧 string[]；条目可勾选完成并划线；一键复制上周（本周全空可用，否则二次确认）；清空本周
import { BRAND_NAME } from '~/constants/site-config'
import { normalizeWeekPlan, toolUid, useToolStore, type WeekPlanDay, type WeekPlanEntry } from '~/composables/useToolStore'

const { state: rawWeek, hydrated: weekHydrated } = useToolStore<unknown>('week', () => [])
const weekPlan = computed<WeekPlanDay[]>(() => normalizeWeekPlan(rawWeek.value))
function writeWeek(next: WeekPlanDay[]) {
  rawWeek.value = next
}

const newWeekItem = ref<Record<string, string>>({})
const actionNotice = ref('')
const actionError = ref('')

function addWeekItem(day: string) {
  const text = (newWeekItem.value[day] ?? '').trim()
  if (!text) return
  const target = weekPlan.value.find((d) => d.day === day)
  if (!target) return
  writeWeek(weekPlan.value.map((d) => (d.day === day ? { ...d, items: [...d.items, { id: toolUid(), text, done: false } as WeekPlanEntry] } : d)))
  newWeekItem.value = { ...newWeekItem.value, [day]: '' }
}
function removeWeekItem(day: string, index: number) {
  writeWeek(weekPlan.value.map((d) => (d.day === day ? { ...d, items: d.items.filter((_, i) => i !== index) } : d)))
}
function toggleWeekItem(day: string, index: number) {
  writeWeek(weekPlan.value.map((d) => {
    if (d.day !== day) return d
    return {
      ...d,
      items: d.items.map((item, i) => {
        if (i !== index) return item
        const normalized: WeekPlanEntry = typeof item === 'string' ? { id: toolUid(), text: item, done: false } : item
        return { ...normalized, done: !normalized.done }
      }),
    }
  }))
}

const isEmptyWeek = computed(() => weekPlan.value.every((d) => d.items.length === 0))
const totalItems = computed(() => weekPlan.value.reduce((sum, d) => sum + d.items.length, 0))
const doneItems = computed(() => weekPlan.value.reduce((sum, d) => sum + d.items.filter((item) => typeof item !== 'string' && item.done).length, 0))

function copyLastWeek() {
  actionNotice.value = ''
  actionError.value = ''
  if (!isEmptyWeek.value && typeof window !== 'undefined' && !window.confirm('本周已有安排，复制将覆盖当前内容，确定继续吗？')) return
  // 纯前端无跨周存储：直接复制当前 week 数据（不跨周存储，按任务书）
  writeWeek(weekPlan.value.map((d) => ({ day: d.day, items: d.items.map((item) => { const e: WeekPlanEntry = typeof item === 'string' ? { id: toolUid(), text: item, done: false } : item; return { ...e } }) })))
  actionNotice.value = '已复制当前安排（本周 ' + totalItems.value + ' 条）'
}

function clearWeek() {
  actionNotice.value = ''
  actionError.value = ''
  if (typeof window !== 'undefined' && !window.confirm('确定清空本周所有安排吗？')) return
  writeWeek(weekPlan.value.map((d) => ({ day: d.day, items: [] })))
  actionNotice.value = '已清空本周安排'
}

function itemText(item: string | WeekPlanEntry): string { return typeof item === 'string' ? item : item.text }
function itemDone(item: string | WeekPlanEntry): boolean { return typeof item !== 'string' && item.done }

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
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p class="text-small text-ink-soft tabular" role="status">共 {{ totalItems }} 条 · 已完成 {{ doneItems }} 条</p>
        <div class="flex flex-wrap items-center gap-2">
          <BaseButton variant="secondary" size="sm" @click="copyLastWeek">一键复制上周</BaseButton>
          <BaseButton variant="ghost" size="sm" :disabled="isEmptyWeek" @click="clearWeek">清空本周</BaseButton>
        </div>
      </div>
      <p v-if="actionError" role="alert" class="mb-3 rounded-md border border-danger px-4 py-2 text-small text-danger">{{ actionError }}</p>
      <p v-if="actionNotice" role="status" class="mb-3 rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ actionNotice }}</p>
      <div class="space-y-3">
        <div v-for="day in weekPlan" :key="day.day" class="rounded-md border border-border p-2">
          <p class="text-small font-medium text-ink">{{ day.day }}</p>
          <ul v-if="day.items.length" class="mt-1 space-y-1">
            <li v-for="(item, index) in day.items" :key="day.day + '-' + index" class="flex items-center gap-2 text-small text-ink-soft">
              <input :id="'week-' + day.day + '-' + index" type="checkbox" :checked="itemDone(item)" @change="toggleWeekItem(day.day, index)">
              <label :for="'week-' + day.day + '-' + index" class="flex-1" :class="itemDone(item) ? 'text-ink-faint line-through' : 'text-ink-soft'">{{ itemText(item) }}</label>
              <BaseButton variant="ghost" size="sm" @click="removeWeekItem(day.day, index)">删除</BaseButton>
            </li>
          </ul>
          <p v-else-if="weekHydrated" class="mt-1 text-caption text-ink-faint">这一天还没有安排。</p>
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
