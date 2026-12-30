<script setup lang="ts">
// 帖子卡（DESIGN_SYSTEM §7.2 / IA v2 §4.2）：纯展示；整卡可点进详情，标题链接为首要可聚焦元素
import type { PostListItem } from '~/types/content'
import { formatDateTime, toDateTimeAttr } from '~/utils/format'
import { ROUTES, userProfilePath } from '~/constants/routes'

const props = defineProps<{
  post: PostListItem
  headingLevel?: 2 | 3
}>()

const postPath = (id: number) => '/community/' + String(id)

// v9 D-047：头像可点——他人进名片，自己进我的主页
const user = useAuthUser()
const authorPath = computed(() =>
  user.value && user.value.id === props.post.author.id ? ROUTES.me : userProfilePath(props.post.author.id),
)
</script>

<template>
  <BaseCard as="article" interactive class="p-4 md:p-6">
    <div class="flex items-start gap-3">
      <AppSmartLink :to="authorPath" :aria-label="'查看 ' + post.author.nickname + ' 的主页'" class="shrink-0 rounded-full focus-visible:outline-none focus-visible:shadow-focus">
        <BaseAvatar :name="post.author.nickname" :src="post.author.avatar_url" size="md" />
      </AppSmartLink>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span class="text-small font-medium text-ink">{{ post.author.nickname }}</span>
          <time class="tabular text-caption text-ink-faint" :datetime="toDateTimeAttr(post.created_at)">{{ formatDateTime(post.created_at) }}</time>
        </div>
        <p v-if="post.author.target_school || post.author.target_major" class="mt-1 text-caption text-ink-soft">
          {{ [post.author.target_school, post.author.target_major].filter(Boolean).join(' · ') }}
        </p>
      </div>
    </div>

    <div class="mt-3 flex flex-wrap items-center gap-2">
      <span v-if="post.pinned" class="inline-flex items-center rounded-pill bg-accent px-2 py-0.5 text-caption font-medium text-on-accent">置顶</span>
      <component :is="headingLevel === 2 ? 'h2' : 'h3'" class="font-serif text-h3 text-ink">
      <NuxtLink
        :to="postPath(post.id)"
        class="rounded-sm transition-colors hover:text-accent focus-visible:outline-none focus-visible:shadow-focus"
      >
        {{ post.title }}
      </NuxtLink>
      </component>
    </div>

    <p v-if="post.excerpt" class="mt-2 line-clamp-3 max-w-prose text-small text-ink-soft">{{ post.excerpt }}</p>

    <div v-if="post.tags.length" class="mt-3 flex flex-wrap gap-2">
      <BaseTag v-for="tag in post.tags" :key="tag">{{ tag }}</BaseTag>
    </div>

    <dl class="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-caption text-ink-soft">
      <div class="inline-flex items-center gap-1">
        <dt class="inline-flex"><BaseIcon name="heart" size="sm" /><span class="sr-only">点赞</span></dt>
        <dd class="tabular">{{ post.like_count }}</dd>
      </div>
      <div class="inline-flex items-center gap-1">
        <dt class="inline-flex"><BaseIcon name="bookmark" size="sm" /><span class="sr-only">收藏</span></dt>
        <dd class="tabular">{{ post.favorite_count }}</dd>
      </div>
      <div class="inline-flex items-center gap-1">
        <dt class="inline-flex"><BaseIcon name="comment" size="sm" /><span class="sr-only">评论</span></dt>
        <dd class="tabular">{{ post.comment_count }}</dd>
      </div>
    </dl>
  </BaseCard>
</template>
