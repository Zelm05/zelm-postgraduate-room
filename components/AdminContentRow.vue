<script setup lang="ts">
// 内容管理行（D-033）：纯展示；删除二次确认，父级提交后从列表移除
import type { AdminContentItem } from '~/types/content'
import { ADMIN_CONTENT_TAB_LABELS } from '~/constants/admin'
import { formatDateTime } from '~/utils/format'

const props = withDefaults(defineProps<{
  item: AdminContentItem
  pending?: boolean
}>(), {
  pending: false,
})

const emit = defineEmits<{ (e: 'remove', id: number, type: AdminContentItem['type']): void }>()

const confirming = ref(false)

function confirmRemove() {
  confirming.value = false
  emit('remove', props.item.id, props.item.type)
}
</script>

<template>
  <BaseCard as="li" class="flex flex-col gap-3 p-4 md:p-5">
    <div class="flex flex-wrap items-center gap-2">
      <BaseTag>{{ ADMIN_CONTENT_TAB_LABELS[item.type] }}</BaseTag>
      <span class="text-caption text-ink-faint">#{{ item.id }}</span>
      <span class="text-caption text-ink-faint">· {{ item.meta }}</span>
      <span class="ml-auto text-caption text-ink-faint">{{ formatDateTime(item.created_at) }}</span>
    </div>
    <h3 class="break-words font-medium text-ink">{{ item.title }}</h3>
    <p class="break-words text-small text-ink-soft">{{ item.excerpt }}</p>
    <p class="text-caption text-ink-faint">作者：{{ item.author }}</p>

    <div class="flex flex-wrap items-center gap-2">
      <template v-if="!confirming">
        <BaseButton variant="ghost" size="sm" :disabled="pending" @click="confirming = true">
          <BaseIcon name="trash" size="sm" />
          删除
        </BaseButton>
      </template>
      <template v-else>
        <span class="text-caption text-danger">确认删除这条内容？删除后前台不再显示。</span>
        <BaseButton variant="danger" size="sm" :disabled="pending" @click="confirmRemove">
          {{ pending ? '处理中…' : '确认删除' }}
        </BaseButton>
        <BaseButton variant="secondary" size="sm" :disabled="pending" @click="confirming = false">取消</BaseButton>
      </template>
    </div>
  </BaseCard>
</template>
