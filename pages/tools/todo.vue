<script setup lang="ts">
// 待办（v5 D-043）：独立工具页；数据存本机 localStorage（键 dsh_tools:{userId|guest}:todo）
// F3（D-054）：就地编辑 / 上移下移 / 清空已完成 / 计数 / 截止日期与优先级（兼容旧 {id,text,done}）
import { BRAND_NAME } from '~/constants/site-config'
import { normalizeTodoList, toolUid, useToolStore, type TodoItem } from '~/composables/useToolStore'

const { state: rawTodos, hydrated: todosHydrated } = useToolStore<unknown>('todo', () => [])
const todos = computed<TodoItem[]>(() => normalizeTodoList(rawTodos.value))
function writeTodos(next: TodoItem[]) {
  rawTodos.value = next.map((item, index) => ({ ...item, order: index }))
}

const newTodo = ref('')
const newDue = ref('')
const newPriority = ref<'normal' | 'high'>('normal')
const editingId = ref<string | null>(null)
const editingText = ref('')
const editInput = ref<HTMLInputElement[] | null>(null)

const doneCount = computed(() => todos.value.filter((t) => t.done).length)

function add() {
  const text = newTodo.value.trim()
  if (!text) return
  const next: TodoItem[] = [...todos.value, {
    id: toolUid(), text, done: false,
    due: newDue.value || undefined,
    priority: newPriority.value,
    order: todos.value.length,
  }]
  writeTodos(next)
  newTodo.value = ''
  newDue.value = ''
  newPriority.value = 'normal'
}
function toggle(item: TodoItem) { writeTodos(todos.value.map((t) => (t.id === item.id ? { ...t, done: !t.done } : t))) }
function remove(id: string) { writeTodos(todos.value.filter((t) => t.id !== id)) }

function startEdit(item: TodoItem) {
  editingId.value = item.id
  editingText.value = item.text
  nextTick(() => { editInput.value?.[0]?.focus() })
}
function commitEdit(item: TodoItem) {
  if (editingId.value !== item.id) return
  const text = editingText.value.trim()
  editingId.value = null
  if (!text || text === item.text) return
  writeTodos(todos.value.map((t) => (t.id === item.id ? { ...t, text } : t)))
}
function cancelEdit() { editingId.value = null; editingText.value = '' }

function move(index: number, delta: number) {
  const target = index + delta
  if (target < 0 || target >= todos.value.length) return
  const next = [...todos.value]
  const [moved] = next.splice(index, 1)
  next.splice(target, 0, moved!)
  writeTodos(next)
}
function cyclePriority(item: TodoItem) {
  writeTodos(todos.value.map((t) => (t.id === item.id ? { ...t, priority: t.priority === 'high' ? 'normal' : 'high' } : t)))
}
function clearDone() {
  if (!doneCount.value) return
  if (typeof window !== 'undefined' && !window.confirm('确定清空 ' + doneCount.value + ' 项已完成待办吗？')) return
  writeTodos(todos.value.filter((t) => !t.done))
}

useHead({ title: computed(() => '待办 · 工具 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <p class="text-small text-ink-soft">
      <NuxtLink to="/tools" class="inline-flex items-center gap-1 text-accent hover:text-accent-hover focus-visible:outline-none focus-visible:shadow-focus">
        <BaseIcon name="arrow-left" size="sm" aria-hidden="true" /> 返回工具
      </NuxtLink>
    </p>
    <header class="py-2 lg:py-4">
      <h1 class="font-serif text-h1 text-ink">待办</h1>
      <p class="mt-2 text-body text-ink-soft">把今天要做的事列出来，逐项勾掉。</p>
    </header>
    <BaseSection title="我的待办" heading-id="tools-todo-heading">
      <form class="flex flex-wrap items-end gap-2" @submit.prevent="add">
        <label class="flex-1 text-small text-ink-soft">
          新待办
          <input v-model="newTodo" type="text" class="mt-1 w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink" placeholder="例如：数学二轮第三章">
        </label>
        <label class="text-small text-ink-soft">
          截止
          <input v-model="newDue" type="date" class="mt-1 rounded-md border border-border-strong bg-input-bg px-2 py-2 text-body text-ink">
        </label>
        <label class="text-small text-ink-soft">
          优先级
          <select v-model="newPriority" class="mt-1 rounded-md border border-border-strong bg-input-bg px-2 py-2 text-body text-ink">
            <option value="normal">普通</option>
            <option value="high">高</option>
          </select>
        </label>
        <BaseButton variant="primary" size="sm" type="submit">添加</BaseButton>
      </form>

      <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p class="text-small text-ink-soft tabular" role="status">共 {{ todos.length }} 项 · 已完成 {{ doneCount }} 项</p>
        <BaseButton v-if="doneCount" variant="ghost" size="sm" @click="clearDone">清空已完成</BaseButton>
      </div>

      <ul v-if="todos.length" class="mt-3 space-y-2">
        <li v-for="(item, index) in todos" :key="item.id" class="flex flex-wrap items-center gap-2 rounded-md border border-border p-2">
          <input :id="'todo-' + item.id" type="checkbox" :checked="item.done" @change="toggle(item)">
          <template v-if="editingId === item.id">
            <input
              ref="editInput"
              v-model="editingText"
              type="text"
              :aria-label="'编辑待办 ' + item.text"
              class="min-w-0 flex-1 rounded-md border border-border-strong bg-input-bg px-2 py-1 text-small text-ink"
              @keydown.enter.prevent="commitEdit(item)"
              @keydown.esc.prevent="cancelEdit"
              @blur="commitEdit(item)"
            >
          </template>
          <template v-else>
            <label :for="'todo-' + item.id" class="flex-1 cursor-text text-small" :class="item.done ? 'text-ink-faint line-through' : 'text-ink'" @click.prevent="startEdit(item)">{{ item.text }}</label>
            <span v-if="item.priority === 'high'" class="rounded-sm bg-accent-soft px-1.5 text-caption text-accent">高</span>
            <span v-if="item.due" class="text-caption text-ink-faint tabular">{{ item.due }}</span>
          </template>
          <div class="ml-auto flex flex-wrap items-center gap-1">
            <BaseButton variant="ghost" size="sm" :disabled="index === 0" :aria-label="'上移 ' + item.text" @click="move(index, -1)">上移</BaseButton>
            <BaseButton variant="ghost" size="sm" :disabled="index === todos.length - 1" :aria-label="'下移 ' + item.text" @click="move(index, 1)">下移</BaseButton>
            <BaseButton variant="ghost" size="sm" :aria-label="'切换优先级 ' + item.text" @click="cyclePriority(item)">优先级</BaseButton>
            <BaseButton variant="danger" size="sm" @click="remove(item.id)">删除</BaseButton>
          </div>
        </li>
      </ul>
      <p v-else class="mt-4 text-small text-ink-faint">{{ todosHydrated ? '还没有待办。' : '加载中…' }}</p>
    </BaseSection>
  </BaseContainer>
</template>
