<script setup lang="ts">
// 站点配置（IA v2 §4.13 / D-033）：仅站长可编辑；管理员可看到无权限说明而不白屏；表单组件纯展示
import type { SiteConfig, SiteConfigSavePayload } from '~/types/content'
import { BRAND_NAME } from '~/constants/site-config'

definePageMeta({
  middleware: 'auth',
  requiresAuth: true,
  requiresAdmin: true,
})

const requestFetch = useRequestFetch()
const auth = useAuth()
const isOwner = computed(() => auth.user.value?.role === 'owner')

const configAsync = useAsyncData<SiteConfig | null>(
  () => 'admin-site-config-' + (auth.user.value?.id ?? 0),
  async () => {
    if (!isOwner.value) return null
    try {
      const res = await requestFetch<{ data: { config: SiteConfig } }>('/api/admin/site-config')
      return res.data.config
    } catch (error) {
      const status = (error as { statusCode?: number; response?: { status?: number }; data?: { statusCode?: number } }).statusCode
        ?? (error as { response?: { status?: number } }).response?.status
        ?? (error as { data?: { statusCode?: number } }).data?.statusCode
      if (status === 403) return null
      throw error
    }
  },
  { default: () => null },
)

if (import.meta.server) await configAsync

const { data: configData, status: configStatus, error: configError, refresh: refreshConfig } = configAsync
const config = ref<SiteConfig | null>(null)
watch(configData, (value) => { config.value = value }, { immediate: true })

const saving = ref(false)
const actionError = ref('')
const actionNotice = ref('')

const pageState = computed<'forbidden' | 'error' | 'loading' | 'ready'>(() => {
  if (!isOwner.value) return 'forbidden'
  if (configError.value) return 'error'
  if (configStatus.value === 'pending') return 'loading'
  return config.value ? 'ready' : 'error'
})

function apiMessage(error: unknown, fallback: string): string {
  const candidate = error as { data?: { message?: string; statusMessage?: string }; message?: string }
  return candidate?.data?.message || candidate?.data?.statusMessage || fallback
}

function retry() {
  configError.value = null
  refreshConfig()
}

async function saveConfig(payload: SiteConfigSavePayload) {
  if (saving.value) return
  actionError.value = ''
  actionNotice.value = ''
  saving.value = true
  try {
    const res = await $fetch<{ data: { config: SiteConfig; updated: number } }>('/api/admin/site-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { config: payload },
    })
    config.value = res.data.config
    actionNotice.value = '已保存 ' + res.data.updated + ' 项配置，刷新前台即可看到变化。'
  } catch (error) {
    actionError.value = apiMessage(error, '保存失败，请稍后重试')
  } finally {
    saving.value = false
  }
}

useHead({ title: computed(() => '站点配置 · 管理后台 · ' + BRAND_NAME) })
</script>

<template>
  <BaseContainer class="max-w-wide">
    <div class="flex flex-col gap-6">
      <header class="relative overflow-hidden rounded-xl border border-border bg-surface p-6 md:p-8">
        <div class="mesh-bg dot-pattern pointer-events-none absolute inset-0 -z-10 rounded-xl opacity-70" aria-hidden="true" />
        <p class="inline-flex items-center gap-2 text-caption font-medium uppercase tracking-wide text-accent">
          <BaseIcon name="shield" size="sm" />
          管理后台 · 站点配置
        </p>
        <h1 class="mt-2 font-serif text-h1 text-ink">站点配置</h1>
        <p class="mt-2 max-w-prose text-body text-ink-soft">
          只更新 site_config 表白名单内的键：站点标题、首页文案、导航标签、倒计时与页脚；保存后前台刷新即时生效。
        </p>
        <div class="mt-4 flex flex-wrap items-center gap-2">
          <BaseButton variant="secondary" size="sm" to="/admin">
            <BaseIcon name="arrow-left" size="sm" />
            返回管理后台
          </BaseButton>
        </div>
      </header>

      <template v-if="pageState === 'forbidden'">
        <h2 class="sr-only">无权限</h2>
        <EmptyState
          variant="missing"
          title="站点配置仅站长可编辑"
          description="当前身份为管理员或普通用户，可以查看内容管理与用户列表，但不能修改站点配置。"
        />
      </template>

      <ErrorState v-else-if="pageState === 'error'" preset="E-1" heading="站点配置" @retry="retry" />

      <div v-else-if="pageState === 'loading'" role="status" aria-busy="true">
        <span class="sr-only">加载中</span>
        <div class="space-y-4" aria-hidden="true">
          <SkeletonBlock v-for="n in 4" :key="n" rounded="lg" class="h-24" />
        </div>
      </div>

      <template v-else-if="config">
        <p v-if="actionError" role="alert" class="rounded-md border border-danger px-4 py-2 text-small text-danger">{{ actionError }}</p>
        <p v-if="actionNotice" role="status" class="rounded-md bg-accent-soft px-4 py-2 text-small text-ink">{{ actionNotice }}</p>
        <section aria-labelledby="site-config-form-heading">
          <h2 id="site-config-form-heading" class="sr-only">站点配置表单</h2>
          <BaseCard class="p-4 md:p-6">
            <SiteConfigForm :config="config" :saving="saving" @save="saveConfig" />
          </BaseCard>
        </section>
      </template>
    </div>
  </BaseContainer>
</template>
