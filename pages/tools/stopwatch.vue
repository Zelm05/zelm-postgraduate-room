<script setup lang="ts">
// 正计时（v5 D-043）：独立工具页；数据存本机 localStorage（键 dsh_tools:{userId|guest}:stopwatch）
import { BRAND_NAME } from '~/constants/site-config'
import { fmtClock, toolUid, useToolStore, type Stopwatch } from '~/composables/useToolStore'

const { state: stopwatches } = useToolStore<Stopwatch[]>('stopwatch', () => [])
const newName = ref('')

function add() {
  stopwatches.value.push({ id: toolUid(), name: newName.value.trim() || '计时 ' + (stopwatches.value.length + 1), elapsed: 0, running: false })
  newName.value = ''
}
function toggle(sw: Stopwatch) { sw.running = !sw.running }
function reset(sw: Stopwatch) { sw.running = false; sw.elapsed = 0 }
function remove(id: string) { stopwatches.value = stopwatches.value.filter((s) => s.id !== id) }

let timer: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  timer = setInterval(() => { for (const sw of stopwatches.value) if (sw.running) sw.elapsed += 1 }, 1000)
})
onBeforeUnmount(() => { if (timer) clearInterval(timer) })

useHead({ title: computed(() => '正计时 · 工具 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <p class="text-small text-ink-soft">
      <NuxtLink to="/tools" class="inline-flex items-center gap-1 text-accent hover:text-accent-hover focus-visible:outline-none focus-visible:shadow-focus">
        <BaseIcon name="arrow-left" size="sm" aria-hidden="true" /> 返回工具
      </NuxtLink>
    </p>
    <header class="py-2 lg:py-4">
      <h1 class="font-serif text-h1 text-ink">正计时</h1>
      <p class="mt-2 text-body text-ink-soft">多个秒表并行，记录每项学习用时。</p>
    </header>
    <BaseSection title="秒表" heading-id="tools-stopwatch-heading">
      <div class="flex flex-wrap items-end gap-2">
        <label class="flex-1 text-small text-ink-soft">
          计时名
          <input v-model="newName" type="text" class="mt-1 w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink" placeholder="例如：英语真题">
        </label>
        <BaseButton variant="primary" size="sm" @click="add">添加</BaseButton>
      </div>
      <ul v-if="stopwatches.length" class="mt-4 space-y-2">
        <li v-for="sw in stopwatches" :key="sw.id" class="flex flex-wrap items-center gap-2 rounded-md border border-border p-2">
          <span class="flex-1 text-small text-ink">{{ sw.name }}</span>
          <span class="tabular text-h3 text-ink">{{ fmtClock(sw.elapsed) }}</span>
          <BaseButton variant="secondary" size="sm" @click="toggle(sw)">{{ sw.running ? '暂停' : '开始' }}</BaseButton>
          <BaseButton variant="ghost" size="sm" @click="reset(sw)">归零</BaseButton>
          <BaseButton variant="danger" size="sm" @click="remove(sw.id)">删除</BaseButton>
        </li>
      </ul>
      <p v-else class="mt-4 text-small text-ink-faint">还没有正计时。</p>
    </BaseSection>
  </BaseContainer>
</template>
