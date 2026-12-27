import type { Ref } from 'vue'
import type { SiteConfig } from '~/types/content'
import { BRAND_NAME, DEFAULT_SITE_CONFIG } from '~/constants/site-config'

// v1 时期写进 D1 的英文站名（seed 未在 R3 改动）；界面统一显示 v2 品牌名，仅作展示层归一化
const LEGACY_TITLES = new Set(['Zelm Postgraduate Study Room'])

function displayTitle(raw: string): string {
  return !raw || LEGACY_TITLES.has(raw.trim()) ? BRAND_NAME : raw
}

// 阶段 7：布局层唯一配置读取点（IA.md §3.1）。
// SSR 首屏经 GET /api/site-config（Nitro 内部请求，binding 只在服务端）读取 D1，结果进 SSR payload；
// 客户端复用 payload，不重复请求。设置 default 兜底：接口失败时用代码默认配置，布局壳仍可渲染。
export function useSiteConfig() {
  const requestFetch = useRequestFetch()
  const { data } = useAsyncData<SiteConfig>('site-config', () => requestFetch('/api/site-config'), {
    default: () => DEFAULT_SITE_CONFIG,
  })
  return computed<SiteConfig>(() => ({
    ...data.value,
    'site.title': displayTitle(data.value['site.title']),
  })) as Ref<SiteConfig>
}

// 阶段 14：首页随机 slogan 候选数组（home.hero.slogans，已去重、去空）；与主标题 home.hero.title 解耦
export function useHeroSlogans() {
  const config = useSiteConfig()
  return computed<string[]>(() => {
    const list = config.value['home.hero.slogans']
    return Array.isArray(list) ? list.filter((s) => typeof s === 'string' && s.trim()) : []
  })
}
