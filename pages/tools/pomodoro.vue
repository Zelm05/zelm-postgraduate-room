<script setup lang="ts">
// 番茄钟（v5 D-043）：独立工具页；数据存本机 localStorage（键 dsh_tools:{userId|guest}:pomodoro）
// F3（D-054）：当日完成数统计（localStorage 按日期键，沿用当前 prefix）；仅在用户已授权时系统通知；
// 可选「专注 25 → 短休 5 → 长休 15」循环提示（页面内倒计时，不改多条任务独立计时主逻辑）
import { BRAND_NAME } from '~/constants/site-config'
import { fmtClock, toolUid, useToolStore, useToolPrefix, type PomodoroTask } from '~/composables/useToolStore'

const { state: tasks } = useToolStore<PomodoroTask[]>('pomodoro', () => [])
const prefix = useToolPrefix()
const newName = ref('')
const newMinutes = ref(25)
const notice = ref('')

const CYCLE_STEPS = [
  { key: 'focus', label: '专注', minutes: 25 },
  { key: 'short', label: '短休', minutes: 5 },
  { key: 'long', label: '长休', minutes: 15 },
] as const
const cycleEnabled = ref(false)
const cycleStep = ref(0)
const cycleRemaining = ref(CYCLE_STEPS[0].minutes * 60)
const cycleRunning = ref(false)

function todayKey(): string {
  const d = new Date()
  return 'done:' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
function readTodayCount(): number {
  if (typeof window === 'undefined') return 0
  try { return Math.max(0, Number(window.localStorage.getItem(prefix.value + todayKey())) || 0) } catch { return 0 }
}
function writeTodayCount(n: number) {
  if (typeof window === 'undefined') return
  try { window.localStorage.setItem(prefix.value + todayKey(), String(n)) } catch { /* ignore */ }
}
const todayDone = ref(0)
onMounted(() => { todayDone.value = readTodayCount() })

const notificationsSupported = computed(() => typeof window !== 'undefined' && 'Notification' in window)
const notificationPermission = ref<NotificationPermission>('default')
const notificationRequested = ref(false)

function enableNotifications() {
  if (!notificationsSupported.value) return
  notificationPermission.value = Notification.permission
  if (Notification.permission === 'granted') { notificationRequested.value = true; return }
  if (Notification.permission === 'denied') { notificationRequested.value = false; return }
  void Notification.requestPermission().then((p) => {
    notificationPermission.value = p
    notificationRequested.value = p === 'granted'
  })
}

function notifyDone(name: string) {
  // 仅在用户已点击「启用系统通知」且已授权时弹出，不主动请求权限
  if (!notificationRequested.value || !notificationsSupported.value) return
  if (Notification.permission !== 'granted') return
  try { new Notification('番茄钟结束', { body: '「' + name + '」完成一个番茄，休息一下吧。' }) } catch { /* ignore */ }
}

function incrementToday() {
  todayDone.value += 1
  writeTodayCount(todayDone.value)
}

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

function cycleStart() { cycleRunning.value = true }
function cyclePause() { cycleRunning.value = false }
function cycleReset() { cycleRunning.value = false; cycleStep.value = 0; cycleRemaining.value = CYCLE_STEPS[0].minutes * 60 }
function cycleSkip() {
  cycleStep.value = (cycleStep.value + 1) % CYCLE_STEPS.length
  cycleRemaining.value = CYCLE_STEPS[cycleStep.value]!.minutes * 60
}
function onCycleFinished() {
  const finished = CYCLE_STEPS[cycleStep.value]!
  if (finished.key === 'focus') {
    incrementToday()
    notice.value = '专注结束，休息一下吧。'
    notifyDone('专注')
  }
  cycleStep.value = (cycleStep.value + 1) % CYCLE_STEPS.length
  cycleRemaining.value = CYCLE_STEPS[cycleStep.value]!.minutes * 60
  cycleRunning.value = true
}

let timer: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  if (notificationsSupported.value) notificationPermission.value = Notification.permission
  timer = setInterval(() => {
    for (const task of tasks.value) {
      if (!task.running) continue
      task.remaining = Math.max(0, task.remaining - 1)
      if (task.remaining === 0) {
        task.running = false
        task.done = true
        incrementToday()
        notice.value = '番茄钟结束：「' + task.name + '」完成一个番茄，休息一下吧。'
        notifyDone(task.name)
      }
    }
    if (cycleRunning.value) {
      cycleRemaining.value = Math.max(0, cycleRemaining.value - 1)
      if (cycleRemaining.value === 0) onCycleFinished()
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
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p class="text-small text-ink-soft tabular" role="status">今日已完成 <strong class="text-ink">{{ todayDone }}</strong> 个番茄</p>
        <BaseButton v-if="notificationsSupported" variant="ghost" size="sm" :disabled="notificationRequested" @click="enableNotifications">
          {{ notificationRequested ? '系统通知已启用' : '启用系统通知' }}
        </BaseButton>
      </div>

      <div class="mb-4 rounded-lg border border-border bg-surface-muted p-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-small font-medium text-ink">循环提醒：专注 25 → 短休 5 → 长休 15</p>
          <label class="inline-flex items-center gap-2 text-small text-ink-soft">
            <input v-model="cycleEnabled" type="checkbox">
            启用
          </label>
        </div>
        <template v-if="cycleEnabled">
          <div class="mt-2 flex flex-wrap items-center gap-3">
            <span class="rounded-pill bg-accent-soft px-2 py-0.5 text-caption text-accent">{{ CYCLE_STEPS[cycleStep]?.label }}阶段</span>
            <span class="tabular text-h3 text-ink">{{ fmtClock(cycleRemaining) }}</span>
            <BaseButton variant="secondary" size="sm" @click="cycleRunning ? cyclePause() : cycleStart()">{{ cycleRunning ? '暂停' : '开始' }}</BaseButton>
            <BaseButton variant="ghost" size="sm" @click="cycleSkip">跳过</BaseButton>
            <BaseButton variant="ghost" size="sm" @click="cycleReset">重置</BaseButton>
          </div>
          <p class="mt-2 text-caption text-ink-faint">阶段自动切换并继续倒计时；不影响下方多个任务独立计时。</p>
        </template>
      </div>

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
