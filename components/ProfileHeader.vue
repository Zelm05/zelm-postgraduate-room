<script setup lang="ts">
// 个人简介头部（IA v2 §4.8 / §4.9 / D-032）：纯展示，不取数；name 作为页面唯一 h1
import type { PublicUserProfile } from '~/types/content'

const props = withDefaults(defineProps<{
  profile: PublicUserProfile
  kicker?: string
}>(), {
  kicker: '',
})

const showProfile = computed(() => props.profile.privacy?.show_profile !== false)
const meta = computed(() =>
  showProfile.value ? [props.profile.target_school, props.profile.target_major].filter(Boolean).join(' · ') : '',
)
</script>

<template>
  <BaseCard as="header" class="relative overflow-hidden p-6 md:p-8">
    <div class="mesh-bg dot-pattern pointer-events-none absolute inset-0 -z-10 rounded-lg opacity-70" aria-hidden="true" />
    <div class="flex flex-col gap-5 md:flex-row md:items-start md:gap-6">
      <BaseAvatar :name="profile.nickname" :src="profile.avatar_url" size="lg" />
      <div class="min-w-0 flex-1">
        <p v-if="kicker" class="text-caption font-medium uppercase tracking-wide text-accent">{{ kicker }}</p>
        <h1 class="mt-1 break-words font-serif text-h1 text-ink">{{ profile.nickname }}</h1>
        <p v-if="profile.signature" class="mt-2 break-words text-body text-ink-soft">“{{ profile.signature }}”</p>
        <p v-if="meta" class="mt-2 inline-flex items-center gap-2 text-small text-ink-soft">
          <BaseIcon name="book" size="sm" />
          {{ meta }}
        </p>
        <p v-if="showProfile && profile.bio" class="mt-3 max-w-prose whitespace-pre-line break-words text-body text-ink">{{ profile.bio }}</p>
        <p v-else-if="showProfile" class="mt-3 text-small text-ink-faint">这位同学还没有填写个人简介。</p>
        <p v-else class="mt-3 text-small text-ink-faint">TA 将个人资料设为不公开。</p>
        <div v-if="$slots.actions" class="mt-5 flex flex-wrap items-center gap-3">
          <slot name="actions" />
        </div>
      </div>
    </div>
  </BaseCard>
</template>
