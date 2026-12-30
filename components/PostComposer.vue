<script setup lang="ts">
// 发帖/评论共用的输入框（R6 任务书 §4）：label 与提示由使用方传入；纯展示、不取数
const props = withDefaults(defineProps<{
  id: string
  label: string
  modelValue: string
  placeholder?: string
  rows?: number
  maxlength?: number
  hint?: string
  errorMessage?: string
  submitLabel?: string
  submitting?: boolean
  submitDisabled?: boolean
  cancelLabel?: string
}>(), {
  placeholder: '',
  rows: 4,
  maxlength: 1000,
  hint: '',
  errorMessage: '',
  submitLabel: '发表评论',
  submitting: false,
  submitDisabled: false,
  cancelLabel: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'submit'): void
  (e: 'cancel'): void
}>()

const inputId = computed(() => props.id)
</script>

<template>
  <form class="flex flex-col gap-3" novalidate @submit.prevent="emit('submit')">
    <div class="flex flex-col gap-1">
      <label :for="inputId" class="text-small font-medium text-ink">{{ label }}</label>
      <textarea
        :id="inputId"
        :value="modelValue"
        :rows="rows"
        :maxlength="maxlength"
        :placeholder="placeholder || undefined"
        :aria-describedby="hint ? inputId + '-hint' : undefined"
        :aria-invalid="errorMessage ? 'true' : undefined"
        class="w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
        @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
      />
      <p v-if="hint" :id="inputId + '-hint'" class="text-caption text-ink-faint">{{ hint }}</p>
    </div>

    <p v-if="errorMessage" role="alert" class="text-small text-danger">{{ errorMessage }}</p>

    <div class="flex flex-wrap items-center justify-end gap-3">
      <BaseButton v-if="cancelLabel" variant="secondary" size="sm" :disabled="submitting" @click="emit('cancel')">
        {{ cancelLabel }}
      </BaseButton>
      <BaseButton variant="primary" size="sm" type="submit" :disabled="submitting || submitDisabled">
        <BaseIcon v-if="!submitting" :name="submitLabel === '发表评论' ? 'send' : 'plus'" size="sm" />
        {{ submitting ? '提交中…' : submitLabel }}
      </BaseButton>
    </div>
  </form>
</template>
