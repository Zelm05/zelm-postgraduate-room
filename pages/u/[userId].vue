<script setup lang="ts">
// 他人公开名片（IA v2 §4.8 / Q1 / D-032）：游客可读；仅展示 GET /api/users/:id 的白名单公开字段
// 「加好友」未登录跳登录，已登录 POST /api/friend-requests；「发消息」跳 /chat?with=<userId>（非好友由私信页提示）
import type { DiarySummary, PublicUserProfile, ResourceItem, WorkItem } from '~/types/content'
import { ROUTES } from '~/constants/routes'
import { openAuthDialog } from '~/composables/useAuthDialog'
import { BRAND_NAME } from '~/constants/site-config'

definePageMeta({
  middleware: 'auth',
  requiresAuth: false,
  key: (route) => route.fullPath,
})

const route = useRoute()
const requestFetch = useRequestFetch()
const user = useAuthUser()
const config = useSiteConfig()

const userId = computed(() => {
  const raw = route.params.userId
  return Array.isArray(raw) ? raw[0] ?? '' : String(raw ?? '')
})

function isNotFound(error: unknown): boolean {
  const e = error as { statusCode?: number; status?: number; response?: { status?: number }; data?: { statusCode?: number } }
  return e?.statusCode === 404 || e?.status === 404 || e?.response?.status === 404 || e?.data?.statusCode === 404
}

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string }; message?: string }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

const profileAsync = useAsyncData<{ found: boolean; profile: PublicUserProfile | null }>(
  () => 'user-profile-' + userId.value + '-' + (user.value?.id ?? 0),
  async () => {
    if (!userId.value) return { found: false, profile: null }
    try {
      const res = await requestFetch<{ data: PublicUserProfile }>('/api/users/' + encodeURIComponent(userId.value))
      return { found: true, profile: res.data }
    } catch (error) {
      if (isNotFound(error)) return { found: false, profile: null }
      throw error
    }
  },
  { default: () => ({ found: true, profile: null }) },
)

if (import.meta.server) await profileAsync

const { data: profileData, status: profileStatus, error: profileError, refresh: refreshProfile } = profileAsync

if (import.meta.server && profileStatus.value === 'success' && !profileData.value.found) {
  setResponseStatus(useRequestEvent()!, 404)
}

const profile = computed(() => (profileData.value.found ? profileData.value.profile : null))
const pageState = computed<'error' | 'loading' | 'missing' | 'ready'>(() => {
  if (profileError.value) return 'error'
  if (profileStatus.value === 'pending') return 'loading'
  if (!profileData.value.found || !profile.value) return 'missing'
  return 'ready'
})

// ── 公开区块（v3 V2 / D-037；v9 D-047 隐私开关）：生活记录 / 资料库 / 项目作品 ──
// 三块各自独立请求与四态（错误 > 关闭 > 空 > 骨架 > 内容）；对方关闭对应开关时显示「TA 将这部分设为不公开」且不发请求
const numericId = computed(() => (/^[1-9][0-9]*$/.test(userId.value) ? Number(userId.value) : 0))

const loggedIn = computed(() => !!user.value)
const isSelf = computed(() => !!profile.value && !!user.value && user.value.id === profile.value.id)

const allowDiaries = computed(() => isSelf.value || (profile.value?.privacy?.show_diaries ?? true))
const allowResources = computed(() => isSelf.value || (profile.value?.privacy?.show_resources ?? true))
const allowWorks = computed(() => isSelf.value || (profile.value?.privacy?.show_works ?? true))

const profileDiariesAsync = useAsyncData<DiarySummary[]>(
  'user-profile-diaries-' + userId.value + '-' + (user.value?.id ?? 0),
  () => (numericId.value && allowDiaries.value) ? requestFetch<DiarySummary[]>('/api/diaries', { query: { authorId: numericId.value } }) : Promise.resolve([]),
  { default: () => [] },
)
const profileResourcesAsync = useAsyncData<ResourceItem[]>(
  'user-profile-resources-' + userId.value + '-' + (user.value?.id ?? 0),
  () => (numericId.value && allowResources.value) ? requestFetch<ResourceItem[]>('/api/resources', { query: { authorId: numericId.value } }) : Promise.resolve([]),
  { default: () => [] },
)
const profileWorksAsync = useAsyncData<WorkItem[]>(
  'user-profile-works-' + userId.value + '-' + (user.value?.id ?? 0),
  () => (numericId.value && allowWorks.value) ? requestFetch<WorkItem[]>('/api/works', { query: { authorId: numericId.value } }) : Promise.resolve([]),
  { default: () => [] },
)
if (import.meta.server) await Promise.all([profileDiariesAsync, profileResourcesAsync, profileWorksAsync])

// 客户端导航：名片先到、隐私开关后到——开关打开时补取内容
watch(allowDiaries, (ok, was) => { if (ok && !was) profileDiariesAsync.refresh() })
watch(allowResources, (ok, was) => { if (ok && !was) profileResourcesAsync.refresh() })
watch(allowWorks, (ok, was) => { if (ok && !was) profileWorksAsync.refresh() })

type BlockState = 'error' | 'hidden' | 'empty' | 'loading' | 'ready'
function blockState(status: { value: string }, error: { value: unknown }, list: { value: unknown[] }, allowed: { value: boolean }): BlockState {
  if (error.value) return 'error'
  if (!allowed.value) return 'hidden'
  if (status.value === 'pending') return 'loading'
  if (!list.value.length) return 'empty'
  return 'ready'
}
const profileDiariesState = computed(() => blockState(profileDiariesAsync.status, profileDiariesAsync.error, profileDiariesAsync.data, allowDiaries))
const profileResourcesState = computed(() => blockState(profileResourcesAsync.status, profileResourcesAsync.error, profileResourcesAsync.data, allowResources))
const profileWorksState = computed(() => blockState(profileWorksAsync.status, profileWorksAsync.error, profileWorksAsync.data, allowWorks))

function retryDiariesBlock() { profileDiariesAsync.error.value = null; profileDiariesAsync.refresh() }
function retryResourcesBlock() { profileResourcesAsync.error.value = null; profileResourcesAsync.refresh() }
function retryWorksBlock() { profileWorksAsync.error.value = null; profileWorksAsync.refresh() }

const sending = ref(false)
const actionError = ref('')
const actionNotice = ref('')
const blocking = ref(false)
const blockConfirming = ref(false)
const blockReason = ref('')
const blocked = ref(false)

async function addFriend() {
  if (!profile.value) return
  if (!user.value) {
    openAuthDialog('login', route.fullPath)
    return
  }
  if (sending.value) return
  sending.value = true
  actionError.value = ''
  actionNotice.value = ''
  try {
    await $fetch('/api/friend-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { toUserId: profile.value.id },
    })
    actionNotice.value = '好友申请已发送，等待对方通过'
  } catch (error) {
    actionError.value = apiMessage(error, '发送好友申请失败，请稍后重试')
  } finally {
    sending.value = false
  }
}

async function sendMessage() {
  if (!profile.value) return
  if (!user.value) {
    openAuthDialog('login', route.fullPath)
    return
  }
  if (isSelf.value) return
  await navigateTo('/chat?with=' + profile.value.id)
}

async function submitBlock() {
  if (!profile.value || blocking.value) return
  if (!user.value) {
    openAuthDialog('login', route.fullPath)
    return
  }
  blocking.value = true
  actionError.value = ''
  actionNotice.value = ''
  try {
    await $fetch('/api/blacklist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { targetUserId: profile.value.id, reason: blockReason.value.trim() },
    })
    blocked.value = true
    blockConfirming.value = false
    blockReason.value = ''
    actionNotice.value = '已拉黑，对方将无法向你发好友申请或私信'
  } catch (error) {
    actionError.value = apiMessage(error, '拉黑失败，请稍后重试')
  } finally {
    blocking.value = false
  }
}

function retryProfile() {
  profileError.value = null
  refreshProfile()
}

useHead({ title: computed(() => (profile.value?.nickname || '用户名片') + ' · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <div class="flex flex-col gap-6">
      <ErrorState v-if="pageState === 'error'" preset="E-1" heading="用户名片" @retry="retryProfile" />

      <template v-else-if="pageState === 'loading'">
        <h1 class="sr-only">用户名片</h1>
        <div role="status" aria-busy="true">
          <span class="sr-only">加载中</span>
          <div class="space-y-4" aria-hidden="true">
            <SkeletonCard :media="false" :rows="3" />
            <div class="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
              <SkeletonBlock v-for="n in 4" :key="n" rounded="lg" class="h-20" />
            </div>
          </div>
        </div>
      </template>

      <template v-else-if="pageState === 'missing'">
        <h1 class="sr-only">找不到这位同学</h1>
        <EmptyState
          title="找不到这位同学"
          description="TA 可能还没有注册，或资料已不可见。"
          variant="missing"
          action-label="返回公共空间"
          :action-to="ROUTES.community"
        />
      </template>

      <template v-else-if="profile">
        <ProfileHeader :profile="profile" kicker="同学名片">
          <template #actions>
            <template v-if="isSelf">
              <BaseButton variant="primary" :to="ROUTES.settings">
                <BaseIcon name="edit" size="sm" />
                编辑资料
              </BaseButton>
              <BaseButton variant="secondary" :to="ROUTES.me">我的主页</BaseButton>
            </template>
            <template v-else>
              <BaseButton variant="primary" :disabled="sending" @click="addFriend">
                <BaseIcon name="user-plus" size="sm" />
                {{ sending ? '发送中…' : '加好友' }}
              </BaseButton>
              <BaseButton variant="secondary" @click="sendMessage">
                <BaseIcon name="send" size="sm" />
                发消息
              </BaseButton>
              <BaseButton v-if="blocked" variant="ghost" size="sm" disabled>
                <BaseIcon name="ban" size="sm" />
                已拉黑
              </BaseButton>
              <BaseButton v-else-if="!blockConfirming" variant="ghost" size="sm" :disabled="blocking" @click="blockConfirming = true">
                <BaseIcon name="ban" size="sm" />
                拉黑
              </BaseButton>
            </template>
          </template>
        </ProfileHeader>

        <div v-if="blockConfirming" class="flex flex-wrap items-center gap-3 rounded-md border border-danger px-4 py-3">
          <label for="block-reason" class="text-small font-medium text-ink">拉黑原因（可选）</label>
          <input
            id="block-reason"
            v-model="blockReason"
            type="text"
            maxlength="100"
            class="min-h-touch min-w-0 flex-1 rounded-md border border-border-strong bg-input-bg px-3 py-2 text-small text-ink focus-visible:outline-none focus-visible:shadow-focus"
          />
          <BaseButton variant="danger" size="sm" :disabled="blocking" @click="submitBlock">
            {{ blocking ? '处理中…' : '确认拉黑' }}
          </BaseButton>
          <BaseButton variant="secondary" size="sm" :disabled="blocking" @click="blockConfirming = false">取消</BaseButton>
        </div>

        <p v-if="!loggedIn" class="text-small text-ink-soft">登录后可以加好友、发私信。</p>
        <p v-if="actionError" role="alert" class="rounded-md border border-danger px-4 py-2 text-small text-danger">{{ actionError }}</p>
        <p v-if="actionNotice" role="status" class="rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ actionNotice }}</p>

        <section aria-labelledby="user-stats-heading">
          <h2 id="user-stats-heading" class="sr-only">学习数据</h2>
          <StatsGrid :stats="profile.stats" />
        </section>

        <BaseSection title="生活记录" heading-id="user-diaries-heading" class="mt-2">
          <ErrorState v-if="profileDiariesState === 'error'" preset="E-1" @retry="retryDiariesBlock" />
          <p v-else-if="profileDiariesState === 'hidden'" class="rounded-md bg-surface-muted px-4 py-3 text-small text-ink-soft">TA 将这部分设为不公开。</p>
          <SkeletonDiaryList v-else-if="profileDiariesState === 'loading'" />
          <EmptyState v-else-if="profileDiariesState === 'empty'" preset="L-1" title="TA 还没有公开的内容" description="TA 公开日记后会出现在这里。" />
          <DiaryListView v-else :diaries="profileDiariesAsync.data.value" :weather="config['weather']" :heading-level="3" />
        </BaseSection>

        <BaseSection title="资料库" heading-id="user-resources-heading">
          <ErrorState v-if="profileResourcesState === 'error'" preset="E-1" @retry="retryResourcesBlock" />
          <p v-else-if="profileResourcesState === 'hidden'" class="rounded-md bg-surface-muted px-4 py-3 text-small text-ink-soft">TA 将这部分设为不公开。</p>
          <SkeletonResourceList v-else-if="profileResourcesState === 'loading'" />
          <EmptyState v-else-if="profileResourcesState === 'empty'" preset="L-4" title="TA 还没有公开的内容" description="TA 公开资料后会出现在这里。" />
          <ResourceList v-else :resources="profileResourcesAsync.data.value" :subjects="config['resources.subjects']" :heading-level="3" />
        </BaseSection>

        <BaseSection title="项目作品" heading-id="user-works-heading">
          <ErrorState v-if="profileWorksState === 'error'" preset="E-1" @retry="retryWorksBlock" />
          <p v-else-if="profileWorksState === 'hidden'" class="rounded-md bg-surface-muted px-4 py-3 text-small text-ink-soft">TA 将这部分设为不公开。</p>
          <SkeletonWorkGrid v-else-if="profileWorksState === 'loading'" />
          <EmptyState v-else-if="profileWorksState === 'empty'" preset="L-6" title="TA 还没有公开的内容" description="TA 公开项目作品后会出现在这里。" />
          <WorkGrid v-else :works="profileWorksAsync.data.value" :heading-level="3" />
        </BaseSection>

        <p class="text-caption text-ink-faint">仅展示公开资料：昵称、头像、简介、签名、目标院校与专业、学习数据。</p>
      </template>
    </div>
  </BaseContainer>
</template>
