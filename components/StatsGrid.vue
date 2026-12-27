<script setup lang="ts">
// 学习数据条（IA v2 §4.8 / D-032；v5 D-043 移除打卡维度）：发帖数 / 好友数 / 勋章数；纯展示
import type { UserStats } from '~/types/content'

const props = defineProps<{
  stats: UserStats
}>()

const cells = computed(() => [
  { key: 'post_count', label: '发布帖子', unit: '条', value: props.stats.post_count },
  { key: 'friend_count', label: '好友', unit: '位', value: props.stats.friend_count },
  { key: 'badge_count', label: '勋章', unit: '枚', value: props.stats.badge_count },
])
</script>

<template>
  <dl class="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4">
    <BaseCard v-for="cell in cells" :key="cell.key" class="flex flex-col gap-1 p-4 text-center md:p-5">
      <dt class="text-caption text-ink-soft">{{ cell.label }}</dt>
      <dd class="tabular font-serif text-h2 font-semibold text-ink">
        {{ cell.value }}<span class="ml-1 text-caption font-normal text-ink-faint">{{ cell.unit }}</span>
      </dd>
    </BaseCard>
  </dl>
</template>
