<script setup lang="ts">
// v3 V2（D-037）：作者自己的内容卡片上的操作区 —— 可见性徽标 + 编辑 / 切换公开 / 删除
// 只负责展示与派发事件，接口调用由所属页面处理
const props = withDefaults(defineProps<{
  published: number
  isPublic: number
  busy?: boolean
  kindLabel?: string
}>(), {
  busy: false,
  kindLabel: '内容',
})

const emit = defineEmits<{
  (e: 'edit'): void
  (e: 'toggle'): void
  (e: 'remove'): void
}>()

const toggleText = computed(() => (props.isPublic === 1 ? '设为私有' : '公开'))
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <ContentStatusBadge :published="published" :is-public="isPublic" />
    <BaseButton variant="secondary" size="sm" :disabled="busy" :aria-label="'编辑' + kindLabel" @click="emit('edit')">
      <BaseIcon name="edit" size="sm" />
      编辑
    </BaseButton>
    <BaseButton variant="secondary" size="sm" :disabled="busy" :aria-label="toggleText + kindLabel" @click="emit('toggle')">
      <BaseIcon :name="isPublic === 1 ? 'lock' : 'check'" size="sm" />
      {{ toggleText }}
    </BaseButton>
    <BaseButton variant="danger" size="sm" :disabled="busy" :aria-label="'删除' + kindLabel" @click="emit('remove')">
      <BaseIcon name="trash" size="sm" />
      删除
    </BaseButton>
  </div>
</template>
