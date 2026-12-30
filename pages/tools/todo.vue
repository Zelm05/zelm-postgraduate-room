<script setup lang="ts">
// 待办（v5 D-043）：独立工具页；数据存本机 localStorage（键 dsh_tools:{userId|guest}:todo）
import { BRAND_NAME } from '~/constants/site-config'
import { toolUid, useToolStore, type TodoItem } from '~/composables/useToolStore'

const { state: todos } = useToolStore<TodoItem[]>('todo', () => [])
const newTodo = ref('')

function add() {
  const text = newTodo.value.trim()
  if (!text) return
  todos.value.push({ id: toolUid(), text, done: false })
  newTodo.value = ''
}
function toggle(item: TodoItem) { item.done = !item.done }
function remove(id: string) { todos.value = todos.value.filter((t) => t.id !== id) }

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
        <BaseButton variant="primary" size="sm" type="submit">添加</BaseButton>
      </form>
      <ul v-if="todos.length" class="mt-4 space-y-2">
        <li v-for="item in todos" :key="item.id" class="flex items-center gap-2 rounded-md border border-border p-2">
          <input :id="'todo-' + item.id" type="checkbox" :checked="item.done" @change="toggle(item)">
          <label :for="'todo-' + item.id" class="flex-1 text-small" :class="item.done ? 'text-ink-faint line-through' : 'text-ink'">{{ item.text }}</label>
          <BaseButton variant="danger" size="sm" @click="remove(item.id)">删除</BaseButton>
        </li>
      </ul>
      <p v-else class="mt-4 text-small text-ink-faint">还没有待办。</p>
    </BaseSection>
  </BaseContainer>
</template>
