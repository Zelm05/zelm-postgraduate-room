<script setup lang="ts">
// 番茄钟（v5 D-043）：独立工具页；数据存本机 localStorage（键 dsh_tools:{userId|guest}:pomodoro）
// 结束只做页面内提示，不调用浏览器 Notification API
import { BRAND_NAME } from '~/constants/site-config'
import { fmtClock, toolUid, useToolStore, type PomodoroTask } from '~/composables/useToolStore'

const { state: tasks } = useToolStore<PomodoroTask[]>('pomodoro', () => [])
const newName = ref('')
const newMinutes = ref(25)
const notice = ref('')

function add() {
  const name = newName.value.trim() || '专注任务'
  const minutes = Math.min(Math.max(Number(newMinutes.value) || 25, 1), 180)
  tasks.value.push({ id: toolUid(), name, minutes, remaining: minutes * 60, running: false, done: false })
  newName.value = ''
  notice.value = ''
}

function toggle(task: PomodoroTask) {
  if (task.done) return
  task.running = !task.running
  notice.value = ''
}

function reset(task: PomodoroTask) {
  task.running = false
  task.done = false
  task.remaining = task.minutes * 60
}

function remove(id: string) {
  tasks.value = tasks.value.filter((t) => t.id !== id)
}

let timer: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  timer = setInterval(() => {
    for (const task of tasks.value) {
      if (!task.running) continue
      task.remaining = Math.max(0, task.remaining - 1)
      if (task.remaining === 0) {
        task.running = false
        task.done = true
        notice.value = '番茄钟结束：「' + task.name + '」完成一个番茄，休息一下吧。'
      }
    }
  }, 1000)
})
onBeforeUnmount(() => { if (timer) clearInterval(timer) })

useHead({ title: computed(() => '番茄钟 · 工具 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <p class="text-small text-ink-soft">
      <NuxtLink to="/tools" class="inline-flex items-center gap-1 text-accent hover:text-accent-hover focus-visible:outline-none focus-visible:shadow-focus">
        <BaseIcon name="arrow-left" size="sm" aria-hidden="true" /> 返回工具
      </NuxtLink>
    </p>
    <header class="py-2 lg:py-4">
      <h1 class="font-serif text-h1 text-ink">番茄钟</h1>
      <p class="mt-2 text-body text-ink-soft">多条专注任务各自计时，完成了就在页面里提示你休息一下。</p>
    </header>
    <BaseSection title="专注任务" heading-id="tools-pomodoro-heading">
      <div class="flex flex-wrap items-end gap-2">
        <label class="flex-1 text-small text-ink-soft">
          任务名
          <input v-model="newName" type="text" class="mt-1 w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink" placeholder="例如：背 100 个单词">
        </label>
        <label class="text-small text-ink-soft">
          分钟
          <input v-model.number="newMinutes" type="number" min="1" max="180" class="mt-1 w-24 rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink">
        </label>
        <BaseButton variant="primary" size="sm" @click="add">添加</BaseButton>
      </div>
      <p v-if="notice" role="status" class="mt-3 rounded-md bg-accent-soft px-3 py-2 text-small text-accent">{{ notice }}</p>
      <ul v-if="tasks.length" class="mt-4 space-y-2">
        <li v-for="task in tasks" :key="task.id" class="flex flex-wrap items-center gap-2 rounded-md border border-border p-2">
          <span class="flex-1 text-small text-ink">{{ task.name }}</span>
          <span class="tabular text-h3 text-ink">{{ fmtClock(task.remaining) }}</span>
          <BaseButton variant="secondary" size="sm" :disabled="task.done" @click="toggle(task)">
            {{ task.running ? '暂停' : task.done ? '已完成' : '开始' }}
          </BaseButton>
          <BaseButton variant="ghost" size="sm" @click="reset(task)">重置</BaseButton>
          <BaseButton variant="danger" size="sm" @click="remove(task.id)">删除</BaseButton>
        </li>
      </ul>
      <p v-else class="mt-4 text-small text-ink-faint">还没有番茄钟任务。</p>
    </BaseSection>
  </BaseContainer>
</template>
