<script setup lang="ts">
// 私信输入框（IA v2 §4.6 / D-031）：Enter 发送、Shift+Enter 换行；纯展示、不取数
import { CHAT_MESSAGE_MAX } from '~/constants/social'

const props = withDefaults(defineProps<{
  modelValue: string
  sending?: boolean
  disabled?: boolean
  maxlength?: number
  peerName?: string
}>(), {
  sending: false,
  disabled: false,
  maxlength: CHAT_MESSAGE_MAX,
  peerName: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'send'): void
}>()

const inputId = 'chat-composer-input'
const length = computed(() => props.modelValue.length)
const over = computed(() => length.value > props.maxlength)
const canSend = computed(() => !props.disabled && !props.sending && props.modelValue.trim().length > 0 && !over.value)

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    if (canSend.value) emit('send')
  }
}
</script>

<template>
  <form class="flex flex-col gap-2" novalidate @submit.prevent="canSend && emit('send')">
    <label :for="inputId" class="sr-only">输入消息{{ peerName ? '给 ' + peerName : '' }}</label>
    <textarea
      :id="inputId"
      :value="modelValue"
      rows="3"
      :maxlength="maxlength + 50"
      :disabled="disabled"
      :aria-invalid="over ? 'true' : undefined"
      :aria-describedby="inputId + '-hint'"
      :placeholder="peerName ? '和 ' + peerName + ' 说点什么…（Enter 发送，Shift+Enter 换行）' : '说点什么…（Enter 发送，Shift+Enter 换行）'"
      class="w-full resize-y rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus disabled:cursor-not-allowed disabled:opacity-60"
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
      @keydown="onKeydown"
    />
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p :id="inputId + '-hint'" class="tabular text-caption" :class="over ? 'text-danger' : 'text-ink-faint'">
        {{ length }} / {{ maxlength }}
      </p>
      <BaseButton variant="primary" size="sm" type="submit" :disabled="!canSend">
        <BaseIcon name="send" size="sm" />
        {{ sending ? '发送中…' : '发送' }}
      </BaseButton>
    </div>
  </form>
</template>
