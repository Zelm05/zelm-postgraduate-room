<script setup lang="ts">
// v6 D-044 附件上传区：点选或拖入文件，走 useAttachmentUpload（图片压缩 <400KB、其他 ≤5MB），
// 上传成功后把 UploadedAttachment 加入 v-model 列表；移除时删除刚上传的附件记录。
import {
  ATTACHMENT_ACCEPT,
  ATTACHMENT_FORMAT_LABEL,
  IMAGE_MIMES,
  fileExtension,
  formatBytes,
  useAttachmentUpload,
  type AttachmentKind,
  type UploadedAttachment,
} from '~/composables/useAttachmentUpload'

const props = withDefaults(defineProps<{
  kind: AttachmentKind
  modelValue: UploadedAttachment[]
  label?: string
  hint?: string
  maxCount?: number
}>(), {
  label: '附件',
  hint: '',
  maxCount: 10,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: UploadedAttachment[]): void
}>()

const { uploading, progress, error, upload, reset } = useAttachmentUpload()
const dragOver = ref(false)
const inputId = computed(() => 'attachment-input-' + props.kind)
const fileInput = ref<HTMLInputElement | null>(null)
const localError = ref('')

function isImage(mime: string): boolean {
  return IMAGE_MIMES.includes((mime || '').toLowerCase())
}

function pick() {
  if (uploading.value) return
  fileInput.value?.click()
}

async function handleFiles(files: FileList | File[] | null | undefined) {
  const list = files ? Array.from(files) : []
  if (!list.length || uploading.value) return
  localError.value = ''
  reset()
  for (const file of list) {
    if (props.modelValue.length >= props.maxCount) {
      localError.value = '最多上传 ' + props.maxCount + ' 个附件'
      break
    }
    try {
      const uploaded = await upload(file, props.kind)
      emit('update:modelValue', [...props.modelValue, uploaded])
    } catch (e) {
      // v10 D-048：透出具体可读原因（客户端校验 / 服务端 4xx·5xx message），不吞成泛化文案
      const reason = (e as { data?: { message?: string; statusMessage?: string }; message?: string })?.data?.message
        || (e as { data?: { statusMessage?: string } })?.data?.statusMessage
        || error.value
        || (e instanceof Error ? e.message : '')
      localError.value = reason || '上传失败，请稍后重试'
      break
    }
  }
  if (fileInput.value) fileInput.value.value = ''
}

function onPickChange(event: Event) {
  const target = event.target as HTMLInputElement
  void handleFiles(target.files)
}

function onDrop(event: DragEvent) {
  dragOver.value = false
  void handleFiles(event.dataTransfer?.files)
}

function onDragOver(event: DragEvent) {
  event.preventDefault()
  dragOver.value = true
}

function onDragLeave() {
  dragOver.value = false
}

async function remove(item: UploadedAttachment) {
  emit('update:modelValue', props.modelValue.filter((a) => a.id !== item.id))
  try {
    await $fetch('/api/attachments/' + item.id, { method: 'DELETE' })
  } catch { /* 存储尚未配置或已删除时忽略 */ }
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <span class="text-small font-medium text-ink">{{ label }}</span>

    <div
      class="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-4 text-center transition-colors"
      :class="dragOver ? 'border-accent bg-accent-soft' : 'border-border-strong bg-surface-muted'"
      role="region"
      aria-label="附件拖放区"
      @dragover="onDragOver"
      @dragleave="onDragLeave"
      @drop.prevent="onDrop"
    >
      <p class="text-small text-ink-soft">把文件拖到这里，或</p>
      <BaseButton type="button" variant="secondary" size="sm" :disabled="uploading" @click="pick">
        <BaseIcon name="plus" size="sm" />
        {{ uploading ? '上传中 ' + progress + '%' : '选择文件' }}
      </BaseButton>
      <input
        :id="inputId"
        ref="fileInput"
        type="file"
        class="sr-only"
        multiple
        :accept="ATTACHMENT_ACCEPT"
        :disabled="uploading"
        @change="onPickChange"
      >
      <p class="text-caption text-ink-faint">
        支持 {{ ATTACHMENT_FORMAT_LABEL }}；图片压缩到 400KB 以内，其他文件不超过 5MB。
      </p>
      <p v-if="hint" class="text-caption text-ink-faint">{{ hint }}</p>
    </div>

    <div v-if="uploading" role="progressbar" :aria-valuenow="progress" aria-valuemin="0" aria-valuemax="100" class="h-2 w-full overflow-hidden rounded-pill bg-surface-muted">
      <div class="h-full rounded-pill bg-accent transition-all" :style="{ width: progress + '%' }" />
    </div>

    <p v-if="localError || error" role="alert" class="text-small text-danger">{{ localError || error }}</p>

    <ul v-if="modelValue.length" class="flex flex-col gap-2" aria-label="已添加的附件">
      <li
        v-for="item in modelValue"
        :key="item.id"
        class="flex items-center gap-3 rounded-md border border-border bg-surface px-3 py-2"
      >
        <img
          v-if="isImage(item.mime)"
          :src="item.url"
          :alt="item.original_name"
          class="h-12 w-12 flex-none rounded-md border border-border object-cover"
        >
        <span v-else class="flex h-12 w-12 flex-none items-center justify-center rounded-md border border-border bg-surface-muted text-ink-soft">
          <BaseIcon name="file-text" size="sm" />
        </span>
        <span class="min-w-0 flex-1">
          <span class="block truncate text-small text-ink">{{ item.original_name }}</span>
          <span class="tabular block text-caption text-ink-faint">{{ formatBytes(item.size_bytes) }} · {{ fileExtension(item.original_name).toUpperCase() || item.mime }}</span>
        </span>
        <BaseButton type="button" variant="ghost" size="sm" aria-label="移除附件" :disabled="uploading" @click="remove(item)">
          <BaseIcon name="close" size="sm" />
        </BaseButton>
      </li>
    </ul>
  </div>
</template>
