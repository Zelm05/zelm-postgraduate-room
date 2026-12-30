<script setup lang="ts">
// 设置页（IA v3 §4.9 / D-032 + D-036）：登录；改昵称/签名/简介/目标院校与专业/头像 URL（users 表已有列）；
// 保存调 POST /api/me/profile，服务端校验，成功后就地更新 useAuth 用户态。密码修改留后续。
// 账号安全 → 黑名单：v3 V1 从 /friends 搬入（列表 + 解除拉黑；添加仍在他人名片页）。
import type { BlacklistItem } from '~/types/content'
import { ROUTES } from '~/constants/routes'
import { openAuthDialog } from '~/composables/useAuthDialog'
import { BRAND_NAME } from '~/constants/site-config'
import { DEFAULT_AVATAR } from '~/constants/profile'
import type { UserPrivacy } from '~/types/content'
import {
  PROFILE_BIO_MAX,
  PROFILE_NICKNAME_MAX,
  PROFILE_SIGNATURE_MAX,
  PROFILE_TARGET_MAX,
} from '~/constants/profile'

definePageMeta({
  middleware: 'auth',
  requiresAuth: true,
})

const user = useAuthUser()
const requestFetch = useRequestFetch()

function initForm() {
  return {
    nickname: user.value?.nickname ?? '',
    avatar_url: user.value?.avatar_url || DEFAULT_AVATAR,
    signature: user.value?.signature ?? '',
    bio: user.value?.bio ?? '',
    target_school: user.value?.target_school ?? '',
    target_major: user.value?.target_major ?? '',
  }
}

const form = reactive(initForm())

// 服务端已带登录态（layout 已 resolveAuthUser），SSR 首屏即可直接渲染表单
const ready = ref(!!user.value)
const loadingProfile = ref(!user.value)
const loadError = ref('')

async function loadProfile() {
  if (user.value) {
    Object.assign(form, initForm())
    ready.value = true
    loadingProfile.value = false
    return
  }
  loadingProfile.value = true
  loadError.value = ''
  try {
    const res = await requestFetch<{ data: { user: typeof user.value } }>('/api/auth/me')
    if (res.data.user) user.value = res.data.user
    Object.assign(form, initForm())
    ready.value = true
  } catch {
    loadError.value = '资料加载失败，请重试'
  } finally {
    loadingProfile.value = false
  }
}

// ── 账号安全 → 黑名单 ─────────────────────────────────────
const blacklist = ref<BlacklistItem[]>([])
const blacklistLoading = ref(true)
const blacklistError = ref('')
const blacklistNotice = ref('')
const blacklistPendingId = ref<number | null>(null)

async function loadBlacklist() {
  blacklistLoading.value = true
  blacklistError.value = ''
  try {
    const res = await requestFetch<{ data: { items: BlacklistItem[] } }>('/api/blacklist')
    blacklist.value = res.data.items
  } catch {
    blacklistError.value = '黑名单加载失败，请重试'
  } finally {
    blacklistLoading.value = false
  }
}

async function unblockUser(blacklistId: number) {
  if (blacklistPendingId.value !== null) return
  blacklistPendingId.value = blacklistId
  blacklistError.value = ''
  blacklistNotice.value = ''
  try {
    await requestFetch('/api/blacklist/' + blacklistId + '/remove', { method: 'POST' })
    blacklist.value = blacklist.value.filter((item) => item.id !== blacklistId)
    blacklistNotice.value = '已解除拉黑'
  } catch {
    blacklistError.value = '解除拉黑失败，请稍后重试'
  } finally {
    blacklistPendingId.value = null
  }
}

onMounted(() => {
  if (!user.value) loadProfile()
  loadBlacklist()
  loadPrivacy()
})

const saving = ref(false)
const formError = ref('')
const notice = ref('')

const nicknameLength = computed(() => Array.from(form.nickname.trim()).length)
const bioLength = computed(() => Array.from(form.bio).length)
const signatureLength = computed(() => Array.from(form.signature).length)

const snapshot = computed(() => initForm())
const dirty = computed(() => (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== snapshot.value[k]))

function validate(): string {
  const nickname = form.nickname.trim()
  if (nickname.length === 0) return '昵称不能为空'
  if (Array.from(nickname).length > PROFILE_NICKNAME_MAX) return '昵称最多 ' + PROFILE_NICKNAME_MAX + ' 个字符'
  if (bioLength.value > PROFILE_BIO_MAX) return '个人简介最多 ' + PROFILE_BIO_MAX + ' 个字符'
  if (signatureLength.value > PROFILE_SIGNATURE_MAX) return '个性签名最多 ' + PROFILE_SIGNATURE_MAX + ' 个字符'
  if (Array.from(form.target_school).length > PROFILE_TARGET_MAX) return '目标院校最多 ' + PROFILE_TARGET_MAX + ' 个字符'
  if (Array.from(form.target_major).length > PROFILE_TARGET_MAX) return '目标专业最多 ' + PROFILE_TARGET_MAX + ' 个字符'
  return ''
}

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string }; message?: string }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

async function save() {
  if (saving.value) return
  formError.value = ''
  notice.value = ''
  const problem = validate()
  if (problem) {
    formError.value = problem
    return
  }
  saving.value = true
  try {
    const res = await $fetch<{ data: { user: NonNullable<typeof user.value> } }>('/api/me/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        nickname: form.nickname.trim(),
        avatar_url: form.avatar_url.trim(),
        bio: form.bio.trim(),
        signature: form.signature.trim(),
        target_school: form.target_school.trim(),
        target_major: form.target_major.trim(),
      },
    })
    user.value = res.data.user
    Object.assign(form, initForm())
    notice.value = '资料已保存'
  } catch (error) {
    formError.value = apiMessage(error, '保存失败，请稍后重试')
  } finally {
    saving.value = false
  }
}

// ── 账号安全：修改密码（v3 V4 / D-039）──────────────────────
const pwd = reactive({ current: '', next: '', confirm: '' })
const pwdVisible = reactive({ current: false, next: false, confirm: false })
const pwdSaving = ref(false)
const pwdError = ref('')

function validatePassword(): string {
  if (!pwd.current) return '请输入当前密码'
  if (!pwd.next) return '请输入新密码'
  if (pwd.next.length < 8 || pwd.next.length > 128 || !/[A-Za-z]/.test(pwd.next) || !/\d/.test(pwd.next)) {
    return '密码至少 8 位，且同时包含字母与数字'
  }
  if (pwd.next === pwd.current) return '新密码不能与当前密码相同'
  if (pwd.next !== pwd.confirm) return '两次输入的新密码不一致'
  return ''
}

async function changePassword() {
  if (pwdSaving.value) return
  pwdError.value = ''
  const problem = validatePassword()
  if (problem) {
    pwdError.value = problem
    return
  }
  pwdSaving.value = true
  try {
    await $fetch('/api/me/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { current_password: pwd.current, new_password: pwd.next },
    })
    user.value = null
    pwd.current = ''
    pwd.next = ''
    pwd.confirm = ''
    openAuthDialog('login', '', '密码已修改，请重新登录')
  } catch (error) {
    pwdError.value = apiMessage(error, '修改密码失败，请稍后重试')
  } finally {
    pwdSaving.value = false
  }
}

// ── 隐私设置四开关（v9 D-047）：勾选即 POST /api/me/privacy 即时保存 ──
const privacy = reactive<UserPrivacy>({ show_profile: true, show_diaries: true, show_resources: true, show_works: true })
const privacyLoading = ref(true)
const privacySaving = ref(false)
const privacyError = ref('')
const privacyNotice = ref('')

const PRIVACY_ITEMS: { key: keyof UserPrivacy; label: string; hint: string }[] = [
  { key: 'show_profile', label: '个人资料', hint: '个性签名、个人简介、目标院校与专业' },
  { key: 'show_diaries', label: '生活记录', hint: '个人空间里的日记' },
  { key: 'show_resources', label: '资料库', hint: '个人空间里的学习资料' },
  { key: 'show_works', label: '项目作品', hint: '个人空间里的项目作品' },
]

async function loadPrivacy() {
  privacyLoading.value = true
  privacyError.value = ''
  try {
    const res = await requestFetch<{ data: { privacy: UserPrivacy } }>('/api/me/privacy')
    Object.assign(privacy, res.data.privacy)
  } catch {
    privacyError.value = '隐私设置加载失败，请重试'
  } finally {
    privacyLoading.value = false
  }
}

async function togglePrivacy(key: keyof UserPrivacy, value: boolean) {
  if (privacySaving.value) return
  privacyError.value = ''
  privacyNotice.value = ''
  const prev = privacy[key]
  privacy[key] = value
  privacySaving.value = true
  try {
    const res = await $fetch<{ data: { privacy: UserPrivacy } }>('/api/me/privacy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { ...privacy },
    })
    Object.assign(privacy, res.data.privacy)
    privacyNotice.value = '隐私设置已保存'
  } catch (error) {
    privacy[key] = prev
    privacyError.value = apiMessage(error, '隐私设置保存失败，请稍后重试')
  } finally {
    privacySaving.value = false
  }
}


// ── 阶段 10（m15996）：导出我的数据 / 注销账号 ────────────────
const exportBusy = ref(false)
const exportError = ref('')
const exportNotice = ref('')

async function exportMyData() {
  if (exportBusy.value) return
  exportBusy.value = true
  exportError.value = ''
  exportNotice.value = ''
  try {
    const res = await requestFetch<Blob>('/api/me/export', { responseType: 'blob' })
    const blob = res instanceof Blob ? res : new Blob([JSON.stringify(res)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const stamp = new Date().toISOString().slice(0, 10)
    a.href = url
    a.download = 'zelm-export-' + stamp + '.json'
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    exportNotice.value = '数据已开始下载'
  } catch (error) {
    exportError.value = apiMessage(error, '导出失败，请稍后重试')
  } finally {
    exportBusy.value = false
  }
}

const deleteConfirmOpen = ref(false)
const deleteConfirmText = ref('')
const deleteBusy = ref(false)
const deleteError = ref('')
const DELETE_CONFIRM_WORD = '注销'

function openDeleteConfirm() {
  deleteConfirmText.value = ''
  deleteError.value = ''
  deleteConfirmOpen.value = true
}

function cancelDeleteConfirm() {
  if (deleteBusy.value) return
  deleteConfirmOpen.value = false
  deleteConfirmText.value = ''
  deleteError.value = ''
}

async function confirmDeleteAccount() {
  if (deleteBusy.value) return
  if (deleteConfirmText.value.trim() !== DELETE_CONFIRM_WORD) {
    deleteError.value = '请输入「' + DELETE_CONFIRM_WORD + '」确认'
    return
  }
  deleteError.value = ''
  deleteBusy.value = true
  try {
    await requestFetch('/api/me/delete', { method: 'POST' })
    user.value = null
    deleteConfirmOpen.value = false
    await navigateTo(ROUTES.home)
  } catch (error) {
    deleteError.value = apiMessage(error, '注销失败，请稍后重试')
  } finally {
    deleteBusy.value = false
  }
}

useHead({ title: computed(() => '设置 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-content">
    <div class="flex flex-col gap-6">
      <h1 class="sr-only">设置</h1>

      <p v-if="loadError" role="alert" class="rounded-md border border-danger px-4 py-2 text-small text-danger">
        {{ loadError }}
        <BaseButton variant="ghost" size="sm" @click="loadProfile">重新加载</BaseButton>
      </p>

      <template v-else-if="ready">
        <section aria-labelledby="settings-profile-heading" class="flex flex-col gap-4">
          <h2 id="settings-profile-heading" class="font-serif text-h2 text-ink">个人信息</h2>

          <div class="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-surface p-4 md:p-5">
            <BaseAvatar :name="form.nickname || '同'" :src="form.avatar_url" size="lg" />
            <div class="min-w-0">
              <p class="text-small font-medium text-ink">{{ form.nickname || '未命名同学' }}</p>
              <BaseButton variant="secondary" size="sm" class="mt-3" :to="ROUTES.me">回到我的主页</BaseButton>
            </div>
          </div>

          <form class="flex flex-col gap-5" novalidate @submit.prevent="save">
            <div class="flex flex-col gap-1">
              <label for="settings-nickname" class="text-small font-medium text-ink">昵称</label>
              <input
                id="settings-nickname"
                v-model="form.nickname"
                type="text"
                :maxlength="PROFILE_NICKNAME_MAX"
                autocomplete="nickname"
                :aria-invalid="formError && (nicknameLength === 0 || nicknameLength > PROFILE_NICKNAME_MAX) ? 'true' : undefined"
                aria-describedby="settings-nickname-hint"
                class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
              />
              <p id="settings-nickname-hint" class="text-caption text-ink-faint">
                1–{{ PROFILE_NICKNAME_MAX }} 个字符 · 当前 <span class="tabular">{{ nicknameLength }}</span>
              </p>
            </div>

            <div class="flex flex-col gap-1">
              <AvatarPicker v-model="form.avatar_url" label="头像" />
              <p class="text-caption text-ink-faint">从八个预设头像中选一个，保存资料后生效。</p>
            </div>

            <div class="flex flex-col gap-1">
              <label for="settings-signature" class="text-small font-medium text-ink">个性签名</label>
              <input
                id="settings-signature"
                v-model="form.signature"
                type="text"
                :maxlength="PROFILE_SIGNATURE_MAX"
                class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
              />
              <p class="text-caption text-ink-faint">最多 {{ PROFILE_SIGNATURE_MAX }} 个字符 · 当前 <span class="tabular">{{ signatureLength }}</span></p>
            </div>

            <div class="flex flex-col gap-1">
              <label for="settings-bio" class="text-small font-medium text-ink">个人简介</label>
              <textarea
                id="settings-bio"
                v-model="form.bio"
                rows="4"
                :maxlength="PROFILE_BIO_MAX"
                class="w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
              />
              <p class="text-caption text-ink-faint">最多 {{ PROFILE_BIO_MAX }} 个字符 · 当前 <span class="tabular">{{ bioLength }}</span></p>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div class="flex flex-col gap-1">
                <label for="settings-school" class="text-small font-medium text-ink">目标院校</label>
                <input
                  id="settings-school"
                  v-model="form.target_school"
                  type="text"
                  :maxlength="PROFILE_TARGET_MAX"
                  class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
                />
              </div>
              <div class="flex flex-col gap-1">
                <label for="settings-major" class="text-small font-medium text-ink">目标专业</label>
                <input
                  id="settings-major"
                  v-model="form.target_major"
                  type="text"
                  :maxlength="PROFILE_TARGET_MAX"
                  class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
                />
              </div>
            </div>

            <p v-if="formError" role="alert" class="rounded-md border border-danger px-4 py-2 text-small text-danger">{{ formError }}</p>
            <p v-if="notice" role="status" class="rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ notice }}</p>

            <div class="flex flex-wrap items-center gap-3">
              <BaseButton type="submit" variant="primary" :disabled="saving || !dirty">
                <BaseIcon name="check" size="sm" />
                {{ saving ? '保存中…' : '保存资料' }}
              </BaseButton>
              <BaseButton variant="secondary" :disabled="saving || !dirty" @click="Object.assign(form, initForm()); formError = ''; notice = ''">
                还原
              </BaseButton>
            </div>
          </form>
        </section>

        <section aria-labelledby="settings-privacy-heading" class="flex flex-col gap-4">
          <h2 id="settings-privacy-heading" class="font-serif text-h2 text-ink">隐私设置</h2>
          <div class="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 md:p-5">
            <p class="max-w-prose text-caption text-ink-faint">关闭后，其他同学在个人名片与公共空间将看不到对应内容；你本人仍可正常查看。勾选即保存。</p>
            <p v-if="privacyError" role="alert" class="rounded-md border border-danger px-4 py-2 text-small text-danger">
              {{ privacyError }}
              <BaseButton variant="ghost" size="sm" @click="loadPrivacy">重新加载</BaseButton>
            </p>
            <p v-if="privacyNotice" role="status" class="rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ privacyNotice }}</p>
            <div v-if="privacyLoading" role="status" aria-busy="true">
              <span class="sr-only">隐私设置加载中</span>
              <div class="space-y-3" aria-hidden="true">
                <SkeletonBlock v-for="n in 4" :key="n" rounded="md" class="h-14" />
              </div>
            </div>
            <ul v-else class="flex flex-col gap-3">
              <li
                v-for="item in PRIVACY_ITEMS"
                :key="item.key"
                class="flex items-start justify-between gap-4 rounded-md border border-border bg-surface p-3"
              >
                <div class="min-w-0">
                  <label :for="'privacy-' + item.key" class="text-small font-medium text-ink">{{ item.label }}</label>
                  <p class="mt-1 text-caption text-ink-soft">{{ item.hint }}</p>
                </div>
                <input
                  :id="'privacy-' + item.key"
                  type="checkbox"
                  role="switch"
                  :checked="privacy[item.key]"
                  :disabled="privacySaving"
                  :aria-checked="privacy[item.key] ? 'true' : 'false'"
                  :aria-label="item.label + '公开'"
                  class="mt-1 h-6 w-10 shrink-0 accent-accent"
                  @change="togglePrivacy(item.key, ($event.target as HTMLInputElement).checked)"
                >
              </li>
            </ul>
          </div>
        </section>

        <section aria-labelledby="settings-security-heading" class="flex flex-col gap-4">
          <h2 id="settings-security-heading" class="font-serif text-h2 text-ink">账号安全</h2>

          <!-- 修改密码 -->
          <div class="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 md:p-5">
            <div>
              <h3 class="text-small font-semibold text-ink">修改密码</h3>
              <p class="mt-1 max-w-prose text-caption text-ink-faint">修改成功后所有设备（包括当前设备）都需要重新登录。</p>
            </div>
            <form class="flex flex-col gap-4" novalidate @submit.prevent="changePassword">
              <div class="flex flex-col gap-1">
                <label for="settings-pwd-current" class="text-small font-medium text-ink">当前密码</label>
                <div class="flex gap-2">
                  <input
                    id="settings-pwd-current"
                    v-model="pwd.current"
                    :type="pwdVisible.current ? 'text' : 'password'"
                    autocomplete="current-password"
                    class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
                  >
                  <BaseButton variant="ghost" size="sm" :aria-label="pwdVisible.current ? '隐藏当前密码' : '显示当前密码'" @click="pwdVisible.current = !pwdVisible.current">
                    {{ pwdVisible.current ? '隐藏' : '显示' }}
                  </BaseButton>
                </div>
              </div>
              <div class="flex flex-col gap-1">
                <label for="settings-pwd-next" class="text-small font-medium text-ink">新密码</label>
                <div class="flex gap-2">
                  <input
                    id="settings-pwd-next"
                    v-model="pwd.next"
                    :type="pwdVisible.next ? 'text' : 'password'"
                    autocomplete="new-password"
                    class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
                  >
                  <BaseButton variant="ghost" size="sm" :aria-label="pwdVisible.next ? '隐藏新密码' : '显示新密码'" @click="pwdVisible.next = !pwdVisible.next">
                    {{ pwdVisible.next ? '隐藏' : '显示' }}
                  </BaseButton>
                </div>
                <p class="text-caption text-ink-faint">至少 8 位，且同时包含字母与数字。</p>
              </div>
              <div class="flex flex-col gap-1">
                <label for="settings-pwd-confirm" class="text-small font-medium text-ink">确认新密码</label>
                <div class="flex gap-2">
                  <input
                    id="settings-pwd-confirm"
                    v-model="pwd.confirm"
                    :type="pwdVisible.confirm ? 'text' : 'password'"
                    autocomplete="new-password"
                    class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
                  >
                  <BaseButton variant="ghost" size="sm" :aria-label="pwdVisible.confirm ? '隐藏确认密码' : '显示确认密码'" @click="pwdVisible.confirm = !pwdVisible.confirm">
                    {{ pwdVisible.confirm ? '隐藏' : '显示' }}
                  </BaseButton>
                </div>
              </div>
              <p v-if="pwdError" role="alert" class="rounded-md border border-danger px-4 py-2 text-small text-danger">{{ pwdError }}</p>
              <div class="flex flex-wrap items-center gap-3">
                <BaseButton type="submit" variant="primary" :disabled="pwdSaving">
                  {{ pwdSaving ? '修改中…' : '修改密码' }}
                </BaseButton>
              </div>
            </form>
          </div>

          <div class="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 md:p-5">
            <div>
              <h3 class="text-small font-semibold text-ink">黑名单</h3>
              <p class="mt-1 max-w-prose text-caption text-ink-faint">
                被拉黑的同学不能向你发好友申请或私信。添加拉黑请前往对方的名片页；在这里查看并解除。
              </p>
            </div>

            <p v-if="blacklistError" role="alert" class="rounded-md border border-danger px-4 py-2 text-small text-danger">
              {{ blacklistError }}
              <BaseButton variant="ghost" size="sm" @click="loadBlacklist">重新加载</BaseButton>
            </p>
            <p v-if="blacklistNotice" role="status" class="rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ blacklistNotice }}</p>

            <div v-if="blacklistLoading" role="status" aria-busy="true">
              <span class="sr-only">黑名单加载中</span>
              <div class="space-y-3" aria-hidden="true">
                <SkeletonBlock v-for="n in 2" :key="n" rounded="md" class="h-20" />
              </div>
            </div>
            <ul v-else-if="blacklist.length" class="flex flex-col gap-3">
              <BlacklistItem
                v-for="item in blacklist"
                :key="item.id"
                :item="item"
                :pending="blacklistPendingId === item.id"
                @remove="unblockUser"
              />
            </ul>
            <p v-else class="rounded-md bg-surface-muted px-4 py-3 text-small text-ink-soft">
              黑名单还是空的。拉黑后，对方将无法向你发好友申请或私信。
            </p>
          </div>
        </section>

        <section aria-labelledby="settings-data-heading" class="flex flex-col gap-4">
          <h2 id="settings-data-heading" class="font-serif text-h2 text-ink">我的数据</h2>

          <div class="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 md:p-5">
            <div>
              <h3 class="text-small font-semibold text-ink">导出我的数据</h3>
              <p class="mt-1 max-w-prose text-caption text-ink-faint">
                以 JSON 文件下载你的个人资料、日记、资料、项目作品、帖子、评论、推荐链接与通知。导出内容不包含登录会话与密码信息。
              </p>
            </div>
            <p v-if="exportError" role="alert" class="rounded-md border border-danger px-4 py-2 text-small text-danger">{{ exportError }}</p>
            <p v-if="exportNotice" role="status" class="rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ exportNotice }}</p>
            <div class="flex flex-wrap items-center gap-3">
              <BaseButton variant="secondary" :disabled="exportBusy" @click="exportMyData">
                <BaseIcon name="file-text" size="sm" />
                {{ exportBusy ? '导出中…' : '导出我的数据' }}
              </BaseButton>
            </div>
          </div>

          <div class="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 md:p-5">
            <div>
              <h3 class="text-small font-semibold text-ink">注销账号</h3>
              <p class="mt-1 max-w-prose text-caption text-ink-faint">
                注销后账号无法再次登录，已发布内容与附件会从站点移除，全部设备上的登录状态同时失效。此操作不可撤销。
              </p>
            </div>
            <div class="rounded-md border border-border bg-surface-muted p-3 text-caption text-ink-soft">
              工具偏好与草稿仅保存在本机浏览器 localStorage，不上传服务器；清除浏览器数据或更换设备不会带走它们。
            </div>
            <div class="flex flex-wrap items-center gap-3">
              <BaseButton variant="danger" :disabled="deleteBusy" @click="openDeleteConfirm">注销账号</BaseButton>
            </div>
          </div>
        </section>
      </template>

      <template v-else>
        <div role="status" aria-busy="true">
          <span class="sr-only">加载中</span>
          <div class="space-y-3" aria-hidden="true">
            <SkeletonBlock v-for="n in 5" :key="n" rounded="md" class="h-12" />
          </div>
        </div>
      </template>
    </div>

    <div v-if="deleteConfirmOpen" class="fixed inset-0 z-40 flex items-center justify-center bg-overlay/65 p-4" role="presentation">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="settings-delete-title"
        aria-describedby="settings-delete-desc"
        class="w-full max-w-md rounded-lg border border-border bg-surface p-5 shadow-lg"
      >
        <h2 id="settings-delete-title" class="font-serif text-h3 text-ink">确认注销账号</h2>
        <p id="settings-delete-desc" class="mt-2 text-small text-ink-soft">
          注销后无法再次登录，你的日记、资料、作品、帖子与评论附件会被清理。请输入「{{ DELETE_CONFIRM_WORD }}」确认。
        </p>
        <div class="mt-4 flex flex-col gap-1">
          <label for="settings-delete-confirm" class="text-small font-medium text-ink">输入「{{ DELETE_CONFIRM_WORD }}」</label>
          <input
            id="settings-delete-confirm"
            v-model="deleteConfirmText"
            type="text"
            autocomplete="off"
            class="min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
          >
        </div>
        <p v-if="deleteError" role="alert" class="mt-3 rounded-md border border-danger px-4 py-2 text-small text-danger">{{ deleteError }}</p>
        <div class="mt-4 flex flex-wrap justify-end gap-3">
          <BaseButton variant="secondary" :disabled="deleteBusy" @click="cancelDeleteConfirm">取消</BaseButton>
          <BaseButton variant="danger" :disabled="deleteBusy" @click="confirmDeleteAccount">
            {{ deleteBusy ? '注销中…' : '确认注销' }}
          </BaseButton>
        </div>
      </div>
    </div>
  </BaseContainer>
</template>
