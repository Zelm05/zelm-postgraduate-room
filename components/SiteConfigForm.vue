<script setup lang="ts">
// 站点配置表单（D-033）：纯展示 + 本地校验，不取数不碰 DB；只编辑白名单键，提交由父页面调用 API
import type { SiteConfig, SiteConfigSavePayload } from '~/types/content'
import { SITE_CONFIG_FIELDS, SITE_CONFIG_NAV_KEYS, defaultNavLabel } from '~/constants/admin'

const props = withDefaults(defineProps<{
  config: SiteConfig
  saving?: boolean
  disabled?: boolean
}>(), {
  saving: false,
  disabled: false,
})

const emit = defineEmits<{ (e: 'save', payload: SiteConfigSavePayload): void }>()

interface FormState {
  'site.title': string
  'site.slogan': string
  'site.description': string
  'home.hero.subtitle': string
  'home.hero.note': string
  'home.hero.slogans': string
  'home.countdown.date': string
  nav: Record<string, string>
}

function fromConfig(config: SiteConfig): FormState {
  const nav: Record<string, string> = {}
  for (const key of SITE_CONFIG_NAV_KEYS) {
    const found = config['nav.items'].find((item) => item.key === key)
    nav[key] = found?.label ?? defaultNavLabel(key)
  }
  return {
    'site.title': config['site.title'],
    'site.slogan': config['site.slogan'],
    'site.description': config['site.description'],
    'home.hero.subtitle': config['home.hero.subtitle'],
    'home.hero.note': config['home.hero.note'],
    'home.hero.slogans': config['home.hero.slogans'].join('\n'),
    'home.countdown.date': config['home.countdown.date'],
    nav,
  }
}

const form = reactive<FormState>(fromConfig(props.config))
const baseline = ref(JSON.stringify(fromConfig(props.config)))
const errors = ref<Record<string, string>>({})
const formError = ref('')

watch(() => props.config, (next) => {
  Object.assign(form, fromConfig(next))
  baseline.value = JSON.stringify(fromConfig(next))
  errors.value = {}
  formError.value = ''
})

const dirty = computed(() => JSON.stringify(form) !== baseline.value)

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function fieldId(key: string): string {
  return 'site-config-' + key.replace(/\./g, '-')
}

function parseSlogans(raw: string): string[] {
  return [...new Set(raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean))]
}

function validate(): SiteConfigSavePayload | null {
  const next: Record<string, string> = {}
  const sloganList = parseSlogans(form['home.hero.slogans'])
  if (sloganList.length < 1 || sloganList.length > 20) next['home.hero.slogans'] = '首页随机 slogan 候选需为 1–20 条'
  for (const s of sloganList) {
    if (Array.from(s).length > 60) next['home.hero.slogans'] = '每条 slogan 不能超过 60 个字符'
  }
  const title = form['site.title'].trim()
  if (Array.from(title).length < 1 || Array.from(title).length > 60) next['site.title'] = '站点标题需为 1–60 个字符'
  if (Array.from(form['site.slogan'].trim()).length > 120) next['site.slogan'] = '站点默认 slogan 不能超过 120 个字符'
  if (Array.from(form['site.description'].trim()).length > 200) next['site.description'] = '站点描述不能超过 200 个字符'
  if (Array.from(form['home.hero.subtitle'].trim()).length > 120) next['home.hero.subtitle'] = '首页副标题不能超过 120 个字符'
  if (Array.from(form['home.hero.note'].trim()).length > 120) next['home.hero.note'] = '首页提示语不能超过 120 个字符'
  const date = form['home.countdown.date'].trim()
  if (date && !DATE_RE.test(date)) next['home.countdown.date'] = '倒计时日期需为 YYYY-MM-DD'
  if (date && DATE_RE.test(date)) {
    const [y, m, d] = date.split('-').map(Number)
    const probe = new Date(Date.UTC(y, m - 1, d))
    if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
      next['home.countdown.date'] = '倒计时日期不是有效日期'
    }
  }
  const nav: Array<{ key: string; label: string }> = []
  for (const key of SITE_CONFIG_NAV_KEYS) {
    const raw = (form.nav[key] ?? '').trim()
    const label = raw || defaultNavLabel(key)
    if (Array.from(label).length > 10) next['nav.' + key] = '导航标签不能超过 10 个字符'
    nav.push({ key, label })
  }
  errors.value = next
  formError.value = ''
  if (Object.keys(next).length) {
    formError.value = '请先修正标红的配置项。'
    return null
  }
  return {
    'site.title': title,
    'site.slogan': form['site.slogan'].trim(),
    'site.description': form['site.description'].trim(),
    'home.hero.subtitle': form['home.hero.subtitle'].trim(),
    'home.hero.note': form['home.hero.note'].trim(),
    'home.hero.slogans': sloganList,
    'home.countdown.date': date,
    'nav.items': nav,
  }
}

function submit() {
  if (props.saving || props.disabled) return
  const payload = validate()
  if (!payload) return
  emit('save', payload)
}

function reset() {
  Object.assign(form, JSON.parse(baseline.value) as FormState)
  errors.value = {}
  formError.value = ''
}

const fieldClass = 'mt-2 min-h-touch w-full rounded-md border border-border-strong bg-input-bg px-3 py-2 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus'
const labelClass = 'text-small font-medium text-ink'
const hintClass = 'mt-1 text-caption text-ink-soft'
</script>

<template>
  <form novalidate class="flex flex-col gap-6" @submit.prevent="submit">
    <div class="rounded-lg border border-border bg-surface-muted px-4 py-3">
      <h2 class="text-small font-semibold text-ink">基础文案</h2>
      <div class="mt-4 grid gap-5 md:grid-cols-2">
        <div>
          <label :for="fieldId('site.title')" :class="labelClass">站点标题</label>
          <input
            :id="fieldId('site.title')"
            v-model="form['site.title']"
            type="text"
            maxlength="60"
            :class="fieldClass"
            :aria-invalid="!!errors['site.title']"
            aria-describedby="site-config-title-hint"
          >
          <p id="site-config-title-hint" :class="hintClass">显示在浏览器标题与页脚，1–60 个字符。</p>
          <p v-if="errors['site.title']" class="mt-1 text-caption text-danger" role="alert">{{ errors['site.title'] }}</p>
        </div>
        <div>
          <label :for="fieldId('site.slogan')" :class="labelClass">站点默认 slogan</label>
          <input
            :id="fieldId('site.slogan')"
            v-model="form['site.slogan']"
            type="text"
            maxlength="120"
            :class="fieldClass"
            :aria-invalid="!!errors['site.slogan']"
          >
          <p :class="hintClass">首页随机候选未命中时的兜底句，可留空。</p>
          <p v-if="errors['site.slogan']" class="mt-1 text-caption text-danger" role="alert">{{ errors['site.slogan'] }}</p>
        </div>
        <div class="md:col-span-2">
          <label :for="fieldId('site.description')" :class="labelClass">站点描述</label>
          <textarea
            :id="fieldId('site.description')"
            v-model="form['site.description']"
            rows="2"
            maxlength="200"
            :class="fieldClass"
            :aria-invalid="!!errors['site.description']"
          />
          <p :class="hintClass">用于 meta description，最多 200 个字符。</p>
          <p v-if="errors['site.description']" class="mt-1 text-caption text-danger" role="alert">{{ errors['site.description'] }}</p>
        </div>
      </div>
    </div>

    <div class="rounded-lg border border-border bg-surface-muted px-4 py-3">
      <h2 class="text-small font-semibold text-ink">首页文案</h2>
      <div class="mt-4 grid gap-5 md:grid-cols-2">
        <div>
          <label :for="fieldId('home.hero.subtitle')" :class="labelClass">首页副标题</label>
          <input :id="fieldId('home.hero.subtitle')" v-model="form['home.hero.subtitle']" type="text" maxlength="120" :class="fieldClass" :aria-invalid="!!errors['home.hero.subtitle']">
          <p :class="hintClass">可留空；留空时首页显示随机 slogan。</p>
          <p v-if="errors['home.hero.subtitle']" class="mt-1 text-caption text-danger" role="alert">{{ errors['home.hero.subtitle'] }}</p>
        </div>
        <div class="md:col-span-2">
          <label :for="fieldId('home.hero.note')" :class="labelClass">首页提示语</label>
          <input :id="fieldId('home.hero.note')" v-model="form['home.hero.note']" type="text" maxlength="120" :class="fieldClass" :aria-invalid="!!errors['home.hero.note']">
          <p v-if="errors['home.hero.note']" class="mt-1 text-caption text-danger" role="alert">{{ errors['home.hero.note'] }}</p>
        </div>
        <div class="md:col-span-2">
          <label :for="fieldId('home.hero.slogans')" :class="labelClass">首页随机 slogan 候选</label>
          <textarea
            :id="fieldId('home.hero.slogans')"
            v-model="form['home.hero.slogans']"
            rows="5"
            :class="fieldClass"
            :aria-invalid="!!errors['home.hero.slogans']"
          />
          <p :class="hintClass">每行一条，1–20 条，每条不超过 60 个字符；重复项会去重。</p>
          <p v-if="errors['home.hero.slogans']" class="mt-1 text-caption text-danger" role="alert">{{ errors['home.hero.slogans'] }}</p>
        </div>
        <div>
          <label :for="fieldId('home.countdown.date')" :class="labelClass">倒计时日期</label>
          <input :id="fieldId('home.countdown.date')" v-model="form['home.countdown.date']" type="text" inputmode="numeric" placeholder="YYYY-MM-DD" maxlength="10" :class="fieldClass" :aria-invalid="!!errors['home.countdown.date']">
          <p :class="hintClass">格式 YYYY-MM-DD，可留空；过期后首页倒计时自动隐藏。</p>
          <p v-if="errors['home.countdown.date']" class="mt-1 text-caption text-danger" role="alert">{{ errors['home.countdown.date'] }}</p>
        </div>
      </div>
    </div>

    <div class="rounded-lg border border-border bg-surface-muted px-4 py-3">
      <h2 class="text-small font-semibold text-ink">主导航标签</h2>
      <p :class="hintClass">只改 7 个主导航项的中文显示名（1–10 个字符）；顺序与路径由代码固定。</p>
      <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="key in SITE_CONFIG_NAV_KEYS" :key="key">
          <label :for="'site-config-nav-' + key" :class="labelClass">{{ defaultNavLabel(key) }}（{{ key }}）</label>
          <input
            :id="'site-config-nav-' + key"
            v-model="form.nav[key]"
            type="text"
            maxlength="10"
            :class="fieldClass"
            :aria-invalid="!!errors['nav.' + key]"
          >
          <p v-if="errors['nav.' + key]" class="mt-1 text-caption text-danger" role="alert">{{ errors['nav.' + key] }}</p>
        </div>
      </div>
    </div>

    <p v-if="formError" class="rounded-md border border-danger px-4 py-2 text-small text-danger" role="alert">{{ formError }}</p>

    <div class="flex flex-wrap items-center gap-3">
      <BaseButton type="submit" :disabled="saving || disabled || !dirty">
        <BaseIcon name="check" size="sm" />
        {{ saving ? '保存中…' : '保存配置' }}
      </BaseButton>
      <BaseButton variant="secondary" :disabled="saving || disabled || !dirty" @click="reset">还原</BaseButton>
      <span class="text-caption text-ink-faint">{{ dirty ? '有未保存的修改' : '当前与已保存配置一致' }}</span>
    </div>
  </form>
</template>
