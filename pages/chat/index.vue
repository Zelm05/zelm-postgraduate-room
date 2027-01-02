<script setup lang="ts">
// 私信页（IA v2 §4.6 / D-031）：左会话列表 + 右聊天窗；增量 ?after= + 5s 轮询（document.hidden 暂停，离开/切会话清理）；?with= 直达
import type { ConversationItem, MessageItem } from '~/types/content'
import { CHAT_POLL_INTERVAL_MS } from '~/constants/social'
import { BRAND_NAME } from '~/constants/site-config'
import { ROUTES, userProfilePath } from '~/constants/routes'

definePageMeta({ middleware: 'auth', requiresAuth: true })

const route = useRoute()
const router = useRouter()
const requestFetch = useRequestFetch()
const user = useAuthUser()

const conversations = ref<ConversationItem[]>([])
const conversationsError = ref(false)
const selectedId = ref<number | null>(null)
const messages = ref<MessageItem[]>([])
const messagesStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const withError = ref('')
const composerText = ref('')
const sending = ref(false)
const sendError = ref('')
const bootstrapState = ref<'loading' | 'ready' | 'error'>('loading')
const lastFailedPayload = ref<{ id: number; body: string } | null>(null)

// F3：草稿按会话 id 存 sessionStorage（刷新/切会话恢复）；未读角标写入 document.title；日期分组
const DRAFT_PREFIX = 'dsh_chat_draft:'
function draftKey(id: number): string { return DRAFT_PREFIX + (user.value?.id ?? 0) + ':' + id }
function loadDraft(id: number): string {
  if (typeof window === 'undefined') return ''
  try { return window.sessionStorage.getItem(draftKey(id)) ?? '' } catch { return '' }
}
function saveDraft(id: number, text: string) {
  if (typeof window === 'undefined') return
  try {
    if (text) window.sessionStorage.setItem(draftKey(id), text)
    else window.sessionStorage.removeItem(draftKey(id))
  } catch { /* ignore */ }
}

const unreadOthers = computed(() => {
  let total = 0
  for (const c of conversations.value) {
    if (c.id === selectedId.value) continue
    total += Math.max(0, Number(c.unread_count) || 0)
  }
  return total
})
const baseTitle = '聊天 · ' + BRAND_NAME
useHead({ title: computed(() => unreadOthers.value > 0 ? '(' + unreadOthers.value + ') ' + baseTitle : baseTitle) })

interface MessageGroup { key: string; date: string; items: MessageItem[] }
function dateLabel(ts: string): string {
  const day = (ts ?? '').slice(0, 10)
  if (!day) return '未知日期'
  return day
}
const messageGroups = computed<MessageGroup[]>(() => {
  const groups: MessageGroup[] = []
  for (const message of messages.value) {
    const date = dateLabel(message.created_at)
    const last = groups[groups.length - 1]
    if (last && last.date === date) last.items.push(message)
    else groups.push({ key: date, date, items: [message] })
  }
  return groups
})

// ── 昵称搜索 · 直接加好友（v5 D-043）────────────────────────────
interface UserSearchItem { id: number; nickname: string; avatar_url: string; signature: string; relation: 'friend' | 'pending' | 'none' }
const searchQuery = ref('')
const searchResults = ref<UserSearchItem[]>([])
const searchState = ref<'idle' | 'loading' | 'done' | 'error'>('idle')
const friendBusyId = ref<number | null>(null)
const friendNotice = ref('')
const friendError = ref('')
let searchTimer: ReturnType<typeof setTimeout> | null = null
let searchSeq = 0

async function runSearch() {
  const q = searchQuery.value.trim()
  friendNotice.value = ''
  friendError.value = ''
  if (!q) {
    searchSeq += 1
    searchResults.value = []
    searchState.value = 'idle'
    return
  }
  const seq = ++searchSeq
  searchState.value = 'loading'
  try {
    const res = await requestFetch<{ data: UserSearchItem[] }>('/api/users/search', { query: { q } })
    if (seq !== searchSeq) return
    searchResults.value = res.data
    searchState.value = 'done'
  } catch {
    if (seq !== searchSeq) return
    searchResults.value = []
    searchState.value = 'error'
  }
}

watch(searchQuery, (value) => {
  if (searchTimer) clearTimeout(searchTimer)
  const q = value.trim()
  if (!q) { runSearch(); return }
  searchTimer = setTimeout(() => { runSearch() }, 300)
})

async function addFriendFromSearch(item: UserSearchItem) {
  if (friendBusyId.value !== null || item.relation !== 'none') return
  friendBusyId.value = item.id
  friendError.value = ''
  friendNotice.value = ''
  try {
    await $fetch('/api/friend-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { toUserId: item.id },
    })
    item.relation = 'pending'
    friendNotice.value = '好友申请已发送，等待对方通过'
  } catch (error) {
    const message = apiMessage(error, '发送好友申请失败，请稍后重试')
    if (message.includes('已经是好友')) item.relation = 'friend'
    if (message.includes('已有待处理')) item.relation = 'pending'
    friendError.value = message
  } finally {
    friendBusyId.value = null
  }
}

let pollTimer: ReturnType<typeof setInterval> | null = null
let loadGeneration = 0
let polling = false

const selectedConversation = computed(() => conversations.value.find((item) => item.id === selectedId.value) ?? null)
const peerName = computed(() => selectedConversation.value?.peer?.nickname || '同学')

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string } }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

function lastMessageId(): number {
  let max = 0
  for (const message of messages.value) if (message.id > max) max = message.id
  return max
}

function messageKey(message: MessageItem): string {
  return message.id > 0 ? String(message.id) : 'tmp-' + message.created_at + '-' + message.body
}

function mergeMessages(incoming: MessageItem[]) {
  const seen = new Set(messages.value.map((m) => m.id))
  const fresh = incoming.filter((m) => !seen.has(m.id))
  if (!fresh.length) return
  messages.value = [...messages.value, ...fresh].sort((a, b) => a.id - b.id)
}

async function loadConversations() {
  try {
    const res = await requestFetch<{ data: ConversationItem[] }>('/api/conversations')
    conversations.value = res.data
    conversationsError.value = false
    return true
  } catch {
    conversationsError.value = true
    return false
  }
}

async function openConversation(id: number, pushQuery = true) {
  clearPoll()
  let targetId = id
  const virtual = conversations.value.find((item) => item.is_virtual && item.id === id)
  selectedId.value = id
  messages.value = []
  messagesStatus.value = 'loading'
  sendError.value = ''
  withError.value = ''
  lastFailedPayload.value = null
  composerText.value = loadDraft(id)
  const generation = ++loadGeneration
  if (virtual) {
    // v9 D-047：好友即会话——虚拟项先建真实会话再切换（?with= 直达同走此路径）
    const peerId = virtual.peer?.id ?? -id
    try {
      const res = await requestFetch<{ data: ConversationItem }>('/api/conversations', {
        method: 'POST',
        body: { peerUserId: peerId },
      })
      if (generation !== loadGeneration) return
      const conv = res.data
      const idx = conversations.value.findIndex((item) => item.id === id)
      if (idx >= 0) conversations.value.splice(idx, 1, conv)
      else if (!conversations.value.some((item) => item.id === conv.id)) conversations.value = [conv, ...conversations.value]
      targetId = conv.id
      selectedId.value = conv.id
    } catch (error) {
      if (generation !== loadGeneration) return
      selectedId.value = null
      messagesStatus.value = 'idle'
      withError.value = apiMessage(error, '暂时无法打开与该同学的私信，请稍后重试')
      return
    }
  }
  const conv = conversations.value.find((item) => item.id === targetId)
  if (conv && conv.unread_count > 0) conv.unread_count = 0
  if (pushQuery) {
    await router.replace({ query: { ...route.query, conv: String(targetId), with: undefined } })
  }
  try {
    const res = await requestFetch<{ data: { items: MessageItem[]; hasMore: boolean } }>(
      '/api/conversations/' + targetId + '/messages',
      { query: { after: 0 } },
    )
    if (generation !== loadGeneration || selectedId.value !== targetId) return
    messages.value = [...res.data.items]
    messagesStatus.value = 'ready'
    startPoll(targetId, generation)
  } catch (error) {
    if (generation !== loadGeneration || selectedId.value !== targetId) return
    messagesStatus.value = 'error'
    sendError.value = apiMessage(error, '会话消息加载失败，请稍后重试')
  }
}

async function pollOnce(id: number, generation: number) {
  if (polling || document.hidden) return
  if (generation !== loadGeneration || selectedId.value !== id) return
  const after = lastMessageId()
  if (after <= 0) return
  polling = true
  try {
    const res = await requestFetch<{ data: { items: MessageItem[]; hasMore: boolean } }>(
      '/api/conversations/' + id + '/messages',
      { query: { after } },
    )
    if (generation !== loadGeneration || selectedId.value !== id) return
    if (res.data.items.length) {
      mergeMessages(res.data.items)
      void loadConversations()
    }
  } catch {
    // 轮询失败静默，下一秒再试
  } finally {
    polling = false
  }
}

function clearPoll() {
  if (pollTimer !== null) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

function startPoll(id: number, generation: number) {
  clearPoll()
  pollTimer = setInterval(() => {
    void pollOnce(id, generation)
  }, CHAT_POLL_INTERVAL_MS)
}

async function backToList() {
  clearPoll()
  loadGeneration += 1
  selectedId.value = null
  messages.value = []
  await router.replace({ query: {} })
}

function retryMessages() {
  if (selectedId.value !== null) void openConversation(selectedId.value, false)
}

function selectConversation(id: number) {
  if (id === selectedId.value) return
  void openConversation(id)
}

async function sendMessage() {
  const text = composerText.value.trim()
  if (!text || sending.value || selectedId.value === null) return
  sending.value = true
  sendError.value = ''
  const id = selectedId.value
  try {
    const res = await requestFetch<{ data: MessageItem }>('/api/conversations/' + id + '/messages', {
      method: 'POST',
      body: { body: text },
    })
    if (selectedId.value !== id) return
    const message = res.data
    if (!messages.value.some((m) => m.id === message.id)) {
      messages.value = [...messages.value, message].sort((a, b) => a.id - b.id)
    }
    composerText.value = ''
    lastFailedPayload.value = null
    saveDraft(id, '')
    const conv = conversations.value.find((item) => item.id === id)
    if (conv) {
      conv.last_message = { id: message.id, body: message.body, sender_id: message.sender_id, created_at: message.created_at }
      conv.last_message_id = message.id
      conv.last_message_at = message.created_at
    }
    conversations.value = [...conversations.value].sort((a, b) => {
      const ta = a.last_message_at || a.created_at
      const tb = b.last_message_at || b.created_at
      if (ta !== tb) return ta < tb ? 1 : -1
      return b.id - a.id
    })
  } catch (error) {
    // F3：发送失败时保留输入文本，并记录 payload 供重试
    lastFailedPayload.value = { id, body: text }
    composerText.value = text
    saveDraft(id, text)
    sendError.value = apiMessage(error, '消息发送失败，请稍后重试')
  } finally {
    sending.value = false
  }
}

function retrySend() {
  const payload = lastFailedPayload.value
  if (!payload || sending.value || selectedId.value !== payload.id) return
  composerText.value = payload.body
  void sendMessage()
}

function clearDraft() {
  if (sending.value) return
  composerText.value = ''
  sendError.value = ''
  lastFailedPayload.value = null
  if (selectedId.value !== null) saveDraft(selectedId.value, '')
}

watch(composerText, (value) => {
  if (selectedId.value !== null) saveDraft(selectedId.value, value)
})

async function bootstrap() {
  bootstrapState.value = 'loading'
  if (!(await loadConversations())) {
    bootstrapState.value = 'error'
    return
  }

  const rawWith = Array.isArray(route.query.with) ? route.query.with[0] : route.query.with
  if (rawWith) {
    const peerId = Number(rawWith)
    if (Number.isSafeInteger(peerId) && peerId > 0) {
      const existing = conversations.value.find((item) => item.peer?.id === peerId)
      if (existing) {
        await openConversation(existing.id, false)
      } else {
        try {
          const res = await requestFetch<{ data: ConversationItem }>('/api/conversations', {
            method: 'POST',
            body: { peerUserId: peerId },
          })
          const conv = res.data
          // 好友虚拟项替换为真实会话
          const virtualIdx = conversations.value.findIndex((item) => item.is_virtual && item.peer?.id === peerId)
          if (virtualIdx >= 0) conversations.value.splice(virtualIdx, 1, conv)
          else if (!conversations.value.some((item) => item.id === conv.id)) {
            conversations.value = [conv, ...conversations.value]
          }
          await openConversation(conv.id, false)
        } catch (error) {
          withError.value = apiMessage(error, '暂时无法打开与该同学的私信，请稍后重试')
        }
      }
    }
  }

  const rawConv = Array.isArray(route.query.conv) ? route.query.conv[0] : route.query.conv
  if (!selectedId.value && rawConv) {
    const convId = Number(rawConv)
    if (Number.isSafeInteger(convId) && conversations.value.some((item) => item.id === convId)) {
      await openConversation(convId, false)
    }
  }

  bootstrapState.value = 'ready'
}

// v9 D-047：头像可点——他人进名片，自己进我的主页
function peerProfilePath(id: number | undefined | null): string {
  if (!id) return ROUTES.community
  return user.value && user.value.id === id ? ROUTES.me : userProfilePath(id)
}

const selectedPeerPath = computed(() => peerProfilePath(selectedConversation.value?.peer?.id))

onMounted(() => {
  void bootstrap()
})

onUnmounted(() => {
  loadGeneration += 1
  clearPoll()
  if (searchTimer) clearTimeout(searchTimer)
})
</script>

<template>
  <BaseContainer class="max-w-wide">
    <h1 class="sr-only">聊天</h1>
    <div class="flex flex-wrap items-center justify-end">
      <BaseButton variant="secondary" :to="ROUTES.community">
        <BaseIcon name="home" size="sm" />
        去公共空间
      </BaseButton>
    </div>

    <div class="mt-6 grid gap-6 lg:grid-cols-3">
      <section aria-labelledby="chat-list-heading" :class="selectedId !== null ? 'hidden lg:block' : 'block'"
        class="min-w-0 rounded-xl border border-border bg-surface p-4 lg:col-span-1">
        <h2 id="chat-list-heading" class="font-serif text-h3 text-ink">会话</h2>

        <div class="mt-3">
          <label for="chat-user-search" class="sr-only">按昵称搜索并加好友</label>
          <input
            id="chat-user-search"
            v-model="searchQuery"
            type="search"
            name="user-search"
            autocomplete="off"
            maxlength="20"
            placeholder="搜索昵称，加好友"
            class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-small text-ink focus-visible:outline-none focus-visible:shadow-focus"
          >
          <p v-if="friendNotice" role="status" class="mt-2 rounded-md bg-accent-soft px-3 py-2 text-small text-ink">{{ friendNotice }}</p>
          <p v-if="friendError" role="alert" class="mt-2 rounded-md border border-danger px-3 py-2 text-small text-danger">{{ friendError }}</p>
          <div v-if="searchQuery.trim()" class="mt-2">
            <p v-if="searchState === 'loading'" role="status" class="text-caption text-ink-faint">搜索中…</p>
            <p v-else-if="searchState === 'error'" role="alert" class="text-caption text-danger">搜索失败，请稍后再试。</p>
            <p v-else-if="searchState === 'done' && !searchResults.length" class="text-caption text-ink-faint">没有找到匹配的同学。</p>
            <ul v-else-if="searchResults.length" class="space-y-2" aria-label="搜索结果">
              <li v-for="item in searchResults" :key="item.id" class="flex items-center gap-2 rounded-md border border-border p-2">
                <AppSmartLink :to="peerProfilePath(item.id)" :aria-label="'查看 ' + item.nickname + ' 的名片'" class="shrink-0 rounded-pill focus-visible:outline-none focus-visible:shadow-focus">
                  <BaseAvatar :name="item.nickname" :src="item.avatar_url" size="sm" />
                </AppSmartLink>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-small font-medium text-ink">{{ item.nickname }}</p>
                  <p v-if="item.signature" class="truncate text-caption text-ink-faint">{{ item.signature }}</p>
                </div>
                <span v-if="item.relation === 'friend'" class="text-caption text-ink-faint">已是好友</span>
                <span v-else-if="item.relation === 'pending'" class="text-caption text-ink-faint">已申请</span>
                <BaseButton v-else variant="secondary" size="sm" :disabled="friendBusyId === item.id" @click="addFriendFromSearch(item)">
                  {{ friendBusyId === item.id ? '发送中…' : '加好友' }}
                </BaseButton>
              </li>
            </ul>
          </div>
        </div>

        <div v-if="bootstrapState === 'error'" class="mt-4">
          <ErrorState preset="E-1" heading="聊天" @retry="bootstrap" />
        </div>
        <div v-else-if="bootstrapState === 'loading'" role="status" aria-busy="true" class="mt-4 space-y-3">
          <span class="sr-only">会话加载中</span>
          <div aria-hidden="true" class="space-y-3">
            <SkeletonBlock v-for="n in 4" :key="n" class="h-16 w-full" rounded="lg" />
          </div>
        </div>
        <p v-else-if="conversationsError" role="alert" class="mt-4 text-small text-danger">会话列表暂未加载出来。</p>

        <ul v-else-if="conversations.length" class="mt-4 space-y-2">
          <ConversationItem
            v-for="conversation in conversations"
            :key="conversation.id"
            :conversation="conversation"
            :active="conversation.id === selectedId"
            @select="selectConversation"
          />
        </ul>

        <div v-else class="mt-4">
          <EmptyState preset="M-1" />
        </div>
      </section>

      <section aria-labelledby="chat-window-heading" :class="selectedId === null ? 'hidden lg:block' : 'block'"
        class="min-w-0 rounded-xl border border-border bg-surface p-4 md:p-6 lg:col-span-2">
        <div v-if="withError" role="alert" class="mb-4 rounded-md border border-danger px-4 py-2 text-small text-danger">{{ withError }}</div>

        <template v-if="selectedConversation">
          <div class="flex items-center gap-3 border-b border-border pb-4">
            <button
              type="button"
              class="inline-flex min-h-touch items-center gap-2 rounded-pill px-3 text-small font-medium text-accent hover:bg-accent-soft focus-visible:outline-none focus-visible:shadow-focus lg:hidden"
              @click="backToList"
            >
                <BaseIcon name="arrow-left" size="sm" />
                返回
            </button>
            <AppSmartLink :to="selectedPeerPath" :aria-label="'查看 ' + peerName + ' 的名片'" class="shrink-0 rounded-pill focus-visible:outline-none focus-visible:shadow-focus">
              <BaseAvatar :name="peerName" :src="selectedConversation.peer?.avatar_url" size="md" />
            </AppSmartLink>
            <div class="min-w-0">
              <h2 id="chat-window-heading" class="truncate text-h3 font-serif text-ink">{{ peerName }}</h2>
              <p class="text-caption text-ink-soft">可以给任意同学发私信；若对方将你拉黑，将无法继续发送。</p>
            </div>
          </div>

          <div v-if="messagesStatus === 'loading'" role="status" aria-busy="true" class="mt-4 space-y-3">
            <span class="sr-only">消息加载中</span>
            <div aria-hidden="true" class="space-y-3">
              <SkeletonBlock v-for="n in 3" :key="n" class="h-12" :class="n % 2 ? 'w-2/3' : 'ml-auto w-1/2'" rounded="lg" />
            </div>
          </div>
          <div v-else-if="messagesStatus === 'error'" class="mt-4">
            <ErrorState preset="E-1" heading="聊天消息" @retry="retryMessages" />
          </div>
          <div v-else class="mt-4">
            <div v-if="messages.length" role="log" aria-live="polite" aria-label="消息列表" class="flex max-h-96 flex-col gap-3 overflow-y-auto pr-1">
              <template v-for="group in messageGroups" :key="group.key">
                <p class="sticky top-0 self-center rounded-pill bg-surface-muted px-2 py-0.5 text-caption text-ink-faint tabular">{{ group.date }}</p>
                <MessageBubble v-for="message in group.items" :key="messageKey(message)" :message="message" :peer-name="peerName" />
              </template>
            </div>
            <EmptyState v-else preset="M-2" />
          </div>

          <div class="mt-4 border-t border-border pt-4">
            <p v-if="sendError" role="alert" class="mb-2 flex flex-wrap items-center gap-2 text-small text-danger">
              <span>{{ sendError }}</span>
              <BaseButton v-if="lastFailedPayload" variant="secondary" size="sm" :disabled="sending" @click="retrySend">重试</BaseButton>
            </p>
            <ChatComposer
              v-model="composerText"
              :sending="sending"
              :peer-name="peerName"
              @send="sendMessage"
            />
            <div class="mt-2 flex justify-end">
              <BaseButton variant="ghost" size="sm" :disabled="sending" @click="clearDraft">清空输入</BaseButton>
            </div>
          </div>
        </template>

        <div v-else class="flex flex-col items-center gap-4 py-12 text-center">
          <h2 id="chat-window-heading" class="sr-only">聊天窗口</h2>
          <BaseIcon name="comment" size="lg" class="text-ink-faint" aria-hidden="true" />
          <p class="font-serif text-h3 text-ink">选择一个会话开始聊天</p>
          <BaseButton variant="secondary" :to="ROUTES.community">去公共空间</BaseButton>
        </div>
      </section>
    </div>
  </BaseContainer>
</template>