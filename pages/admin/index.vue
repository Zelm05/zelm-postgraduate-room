<script setup lang="ts">
// 管理后台首页（IA v2 §4.13 / D-033）：站长与管理员可进；三块入口卡 + 说明；普通用户由 auth 中间件拦 403
import { ROUTES } from '~/constants/routes'
import { BRAND_NAME } from '~/constants/site-config'

definePageMeta({
  middleware: 'auth',
  requiresAuth: true,
  requiresAdmin: true,
})

const user = useAuth()
const role = computed(() => user.user.value?.role ?? 'user')
const isOwner = computed(() => role.value === 'owner')

const entries = computed(() => [
  {
    key: 'users',
    title: '用户管理',
    description: isOwner.value
      ? '查看全部用户，改角色、禁用启用、删除账号（站长账号受保护）。'
      : '只读查看用户列表与发帖数；改角色、禁用与删除仅站长可操作。',
    to: '/admin/users',
    icon: 'user' as const,
    note: isOwner.value ? '全权限' : '只读',
  },
  {
    key: 'content',
    title: '内容管理',
    description: '审核并删除帖子、评论、日记、资料与项目作品，删除前需二次确认。',
    to: '/admin/content',
    icon: 'file-text' as const,
    note: '可审核删除',
  },
  {
    key: 'announcements',
    title: '公告管理',
    description: '发布、编辑、启停与删除站点公告；启用的公告显示在首页与公共空间顶部。',
    to: '/admin/announcements',
    icon: 'bell' as const,
    note: '可管理',
  },
  {
    key: 'site-config',
    title: '站点配置',
    description: isOwner.value
      ? '编辑站点标题、首页文案、导航标签与页脚等白名单配置，保存后前台即时生效。'
      : '站点配置仅站长可编辑；管理员可查看说明但无保存权限。',
    to: isOwner.value ? '/admin/site-config' : '',
    icon: 'settings' as const,
    note: isOwner.value ? '仅站长' : '仅站长可编辑',
    locked: !isOwner.value,
  },
  {
    key: 'reports',
    title: '举报审核',
    description: '查看并处理帖子与评论举报单，支持待处理/已处理/已驳回筛选。',
    to: '/admin/reports',
    icon: 'flag' as const,
    note: '可审核',
  },
  {
    key: 'dashboard',
    title: '数据看板',
    description: '只读查看用户数、近 7 日内容增长、今日活跃、附件体积与限流记录。',
    to: '/admin/dashboard',
    icon: 'chart' as const,
    note: '只读',
  },
])

useHead({ title: computed(() => '管理后台 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <div class="flex flex-col gap-6">
      <header class="relative overflow-hidden rounded-xl border border-border bg-surface p-6 md:p-8">
        <div class="mesh-bg dot-pattern pointer-events-none absolute inset-0 -z-10 rounded-xl opacity-70" aria-hidden="true" />
        <p class="inline-flex items-center gap-2 text-caption font-medium uppercase tracking-wide text-accent">
          <BaseIcon name="shield" size="sm" />
          管理后台
        </p>
        <h1 class="mt-2 font-serif text-h1 text-ink">管理后台</h1>
        <p class="mt-2 max-w-prose text-body text-ink-soft">
          用户管理、内容管理、公告管理、站点配置、举报审核与数据看板；权限差在服务端与页面双重落实，普通用户看不到入口也进不来。
        </p>
        <p class="mt-3 text-small text-ink-soft">
          当前身份：<AdminRoleBadge :role="role" />
        </p>
      </header>

      <section aria-labelledby="admin-entries-heading">
        <h2 id="admin-entries-heading" class="sr-only">后台模块</h2>
        <ul class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <li v-for="entry in entries" :key="entry.key">
            <NuxtLink
              v-if="!entry.locked"
              :to="entry.to"
              class="block rounded-lg focus-visible:outline-none focus-visible:shadow-focus"
            >
              <BaseCard interactive class="flex h-full flex-col gap-2 p-5">
                <div class="flex items-center gap-2">
                  <BaseIcon :name="entry.icon" size="md" class="text-accent" />
                  <h3 class="font-serif text-h3 text-ink">{{ entry.title }}</h3>
                </div>
                <p class="text-small text-ink-soft">{{ entry.description }}</p>
                <div class="mt-auto flex flex-wrap items-center gap-2 pt-2">
                  <BaseTag>{{ entry.note }}</BaseTag>
                  <BaseIcon name="arrow-right" size="sm" class="text-accent" />
                </div>
              </BaseCard>
            </NuxtLink>
            <BaseCard v-else class="flex h-full flex-col gap-2 p-5" aria-disabled="true">
              <div class="flex items-center gap-2">
                <BaseIcon :name="entry.icon" size="md" class="text-ink-faint" />
                <h3 class="font-serif text-h3 text-ink-soft">{{ entry.title }}</h3>
              </div>
              <p class="text-small text-ink-soft">{{ entry.description }}</p>
              <div class="mt-auto flex flex-wrap items-center gap-2 pt-2">
                <BaseTag>{{ entry.note }}</BaseTag>
                <BaseIcon name="lock" size="sm" class="text-ink-faint" />
              </div>
            </BaseCard>
          </li>
        </ul>
      </section>

      <section aria-labelledby="admin-notes-heading">
        <h2 id="admin-notes-heading" class="font-serif text-h2 text-ink">权限说明</h2>
        <ul class="mt-3 list-disc space-y-1 pl-5 text-small text-ink-soft">
          <li>站长（owner）：全部权限——改角色、禁用启用、删除用户、内容审核删除、公告管理、站点配置；站长账号不可被降权、禁用或删除。</li>
          <li>管理员（admin）：内容审核删除、公告管理 + 用户列表只读；不能改角色、不能禁用或删除用户、不能改站点配置。</li>
          <li>普通用户：访问 /admin 由中间件返回 403；导航菜单不显示管理后台入口。</li>
          <li>本轮不含举报 / 投诉、数据看板与勋章发放。</li>
        </ul>
      </section>

      <div>
        <BaseButton variant="secondary" :to="ROUTES.home">
          <BaseIcon name="arrow-left" size="sm" />
          返回首页
        </BaseButton>
      </div>
    </div>
  </BaseContainer>
</template>
