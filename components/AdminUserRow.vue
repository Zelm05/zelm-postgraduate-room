<script setup lang="ts">
// 用户管理行（D-033）：纯展示；角色/禁用/删除均需二次确认，父级提交后由页面刷新
import type { AdminUserItem } from '~/types/content'
import { ADMIN_ROLE_LABELS, ADMIN_STATUS_LABELS } from '~/constants/admin'
import { formatDateTime } from '~/utils/format'

const props = withDefaults(defineProps<{
  item: AdminUserItem
  canManage?: boolean
  pending?: boolean
}>(), {
  canManage: false,
  pending: false,
})

const emit = defineEmits<{
  (e: 'role', id: number, role: 'user' | 'admin'): void
  (e: 'status', id: number, status: 'active' | 'banned'): void
  (e: 'remove', id: number): void
}>()

type ConfirmKind = 'role' | 'status' | 'delete' | null
const confirming = ref<ConfirmKind>(null)

const isOwner = computed(() => props.item.role === 'owner')
const actionable = computed(() => props.canManage && !isOwner.value)
const nextRole = computed<'user' | 'admin'>(() => (props.item.role === 'admin' ? 'user' : 'admin'))
const nextRoleLabel = computed(() => (nextRole.value === 'admin' ? '设为管理员' : '降为普通用户'))
const isBanned = computed(() => props.item.status === 'banned')

function ask(kind: ConfirmKind) {
  if (props.pending) return
  confirming.value = confirming.value === kind ? null : kind
}

function confirmRole() {
  confirming.value = null
  emit('role', props.item.id, nextRole.value)
}

function confirmStatus() {
  confirming.value = null
  emit('status', props.item.id, isBanned.value ? 'active' : 'banned')
}

function confirmDelete() {
  confirming.value = null
  emit('remove', props.item.id)
}
</script>

<template>
  <BaseCard as="li" class="flex flex-col gap-3 p-4 md:p-5">
    <div class="flex flex-wrap items-start gap-3">
      <BaseAvatar :name="item.nickname" :src="item.avatar_url" size="md" />
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span class="text-small font-medium text-ink">{{ item.nickname }}</span>
          <AdminRoleBadge :role="item.role" />
          <span
            class="rounded-pill border px-2 py-0.5 text-caption"
            :class="item.status === 'active' ? 'border-border bg-surface-muted text-ink-soft' : 'border-danger text-danger'"
          >
            {{ ADMIN_STATUS_LABELS[item.status] }}
          </span>
        </div>
        <p class="mt-1 break-all text-caption text-ink-soft">{{ item.email }}</p>
        <dl class="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-caption text-ink-faint">
          <div class="flex gap-1"><dt>UID</dt><dd class="tabular">{{ item.id }}</dd></div>
          <div class="flex gap-1"><dt>发帖</dt><dd class="tabular">{{ item.post_count }}</dd></div>
          <div class="flex gap-1"><dt>注册于</dt><dd class="tabular">{{ formatDateTime(item.created_at) }}</dd></div>
          <div class="flex gap-1"><dt>最近登录</dt><dd class="tabular">{{ item.last_login_at ? formatDateTime(item.last_login_at) : '—' }}</dd></div>
        </dl>
      </div>
    </div>

    <div v-if="canManage && !actionable" class="text-caption text-ink-faint">
      站长账号受保护，{{ isOwner ? '不可改角色、禁用或删除' : '当前状态无法操作' }}。
    </div>

    <div v-if="actionable" class="flex flex-wrap items-center gap-2">
      <template v-if="confirming === 'role'">
        <span class="text-caption text-danger">确认将「{{ item.nickname }}」{{ nextRoleLabel }}？</span>
        <BaseButton variant="danger" size="sm" :disabled="pending" @click="confirmRole">确认{{ nextRoleLabel }}</BaseButton>
        <BaseButton variant="secondary" size="sm" :disabled="pending" @click="confirming = null">取消</BaseButton>
      </template>
      <template v-else-if="confirming === 'status'">
        <span class="text-caption text-danger">
          {{ isBanned ? '确认重新启用该用户？' : '确认禁用该用户？其已登录会话将立即失效。' }}
        </span>
        <BaseButton variant="danger" size="sm" :disabled="pending" @click="confirmStatus">{{ isBanned ? '确认启用' : '确认禁用' }}</BaseButton>
        <BaseButton variant="secondary" size="sm" :disabled="pending" @click="confirming = null">取消</BaseButton>
      </template>
      <template v-else-if="confirming === 'delete'">
        <span class="text-caption text-danger">确认删除「{{ item.nickname }}」？删除后其账号不可登录，内容保留。</span>
        <BaseButton variant="danger" size="sm" :disabled="pending" @click="confirmDelete">确认删除</BaseButton>
        <BaseButton variant="secondary" size="sm" :disabled="pending" @click="confirming = null">取消</BaseButton>
      </template>
      <template v-else>
        <BaseButton variant="ghost" size="sm" :disabled="pending" @click="ask('role')">{{ nextRoleLabel }}</BaseButton>
        <BaseButton variant="ghost" size="sm" :disabled="pending" @click="ask('status')">{{ isBanned ? '启用' : '禁用' }}</BaseButton>
        <BaseButton variant="ghost" size="sm" :disabled="pending" @click="ask('delete')">删除</BaseButton>
      </template>
    </div>
  </BaseCard>
</template>
