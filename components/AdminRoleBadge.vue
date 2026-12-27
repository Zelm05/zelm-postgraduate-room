<script setup lang="ts">
// 角色徽标（D-033）：纯展示，不取数不碰 DB
import type { AdminUserItem } from '~/types/content'
import { ADMIN_ROLE_LABELS } from '~/constants/admin'

const props = withDefaults(defineProps<{
  role: AdminUserItem['role']
}>(), {})

const ROLE_CLASS: Record<AdminUserItem['role'], string> = {
  owner: 'border-accent bg-accent-soft text-accent',
  admin: 'border-border-strong bg-surface-muted text-ink',
  user: 'border-border bg-surface text-ink-soft',
}

const label = computed(() => ADMIN_ROLE_LABELS[props.role])
</script>

<template>
  <span
    class="inline-flex items-center gap-1 rounded-pill border px-2 py-0.5 text-caption font-medium"
    :class="ROLE_CLASS[role]"
  >
    <BaseIcon v-if="role === 'owner'" name="shield" size="sm" />
    {{ label }}
  </span>
</template>
