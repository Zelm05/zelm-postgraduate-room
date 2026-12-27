<script setup lang="ts">
// 黑名单条目（IA v2 §4.5 / D-032）：纯展示；解除拉黑需二次确认（组件内确认，父级提交后移除）
import type { BlacklistItem } from '~/types/content'
import { formatDateTime } from '~/utils/format'

const props = withDefaults(defineProps<{
  item: BlacklistItem
  pending?: boolean
}>(), {
  pending: false,
})

const emit = defineEmits<{ (e: 'remove', blacklistId: number): void }>()

const confirming = ref(false)
const subtitle = computed(() =>
  [props.item.target.target_school, props.item.target.target_major].filter(Boolean).join(' · '),
)

function confirmRemove() {
  confirming.value = false
  emit('remove', props.item.id)
}
</script>

<template>
  <BaseCard as="li" class="flex flex-col gap-4 p-4 md:p-5">
    <div class="flex items-start gap-3">
      <BaseAvatar :name="item.target.nickname" :src="item.target.avatar_url" size="md" />
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span class="text-small font-medium text-ink">{{ item.target.nickname }}</span>
          <span v-if="subtitle" class="text-caption text-ink-soft">{{ subtitle }}</span>
        </div>
        <p v-if="item.reason" class="mt-1 break-words text-small text-ink-soft">拉黑原因：{{ item.reason }}</p>
        <p class="mt-1 text-caption text-ink-faint">拉黑于 {{ formatDateTime(item.created_at) }}</p>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <template v-if="!confirming">
        <BaseButton variant="ghost" size="sm" :disabled="pending" @click="confirming = true">
          {{ pending ? '处理中…' : '解除拉黑' }}
        </BaseButton>
      </template>
      <template v-else>
        <span class="text-caption text-danger">确认解除拉黑？对方将可以再次申请加你为好友。</span>
        <BaseButton variant="danger" size="sm" :disabled="pending" @click="confirmRemove">
          {{ pending ? '处理中…' : '确认解除' }}
        </BaseButton>
        <BaseButton variant="secondary" size="sm" :disabled="pending" @click="confirming = false">取消</BaseButton>
      </template>
    </div>
  </BaseCard>
</template>
