// Nuxt 3 + Nitro（D-001）；Nitro preset 固定 cloudflare_module：
// - 生产 build 走 cloudflare-module（Workers 产物）
// - 本地 dev 由 Nitro 自动按别名解析为 cloudflare-dev 模拟预设，经 wrangler getPlatformProxy 注入 event.context.cloudflare.env.DB
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  modules: ['@nuxtjs/tailwindcss'],
  css: ['~/assets/css/tokens.css'],
  tailwindcss: {
    configPath: 'tailwind.config.ts',
    viewer: false,
  },
  app: {
    pageTransition: { name: 'page', mode: 'out-in' },
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      // m14200 阶段 C：以下 title/meta 仅作静态兜底；运行期由 layouts/default.vue 的 useSeoMeta 按后台 site_config 覆盖
      title: 'Zelm Postgraduate Room',
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      ],
      meta: [
        { name: 'description', content: 'Zelm Postgraduate Room：记录复习日常、整理资料与项目作品，和同学一起坐下来学习。' },
        // OG / social meta（v3 V1）：先只配文字，og:image 待后续补图再开
        { property: 'og:title', content: 'Zelm Postgraduate Room' },
        { property: 'og:description', content: 'Zelm Postgraduate Room：记录复习日常、整理资料与项目作品，和同学一起坐下来学习。' },
        { property: 'og:type', content: 'website' },
        { property: 'og:url', content: 'https://luminae.dpdns.org' },
        { property: 'og:site_name', content: 'Zelm Postgraduate Room' },
        { name: 'twitter:card', content: 'summary' },
        { name: 'twitter:title', content: 'Zelm Postgraduate Room' },
        { name: 'twitter:description', content: 'Zelm Postgraduate Room：记录复习日常、整理资料与项目作品，和同学一起坐下来学习。' },
        { name: 'robots', content: 'index, follow' },
        // { property: 'og:image', content: 'https://luminae.dpdns.org/og-image.png' },
      ],
    },
  },
  nitro: {
    preset: 'cloudflare_module',
    // m14577 阶段 2：安全响应头与分类缓存。
    // Nitro 2 没有全局 headers 字段，因此用 routeRules '/**' 承载默认安全头；
    // 更具体的规则（/api/**、/images/** 等）在其后声明，Nitro 按匹配合并 headers。
    routeRules: {
      '/**': {
        headers: {
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
          'X-Frame-Options': 'DENY',
          'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
          // HSTS 仅生产构建下发；本地 nuxt dev（NODE_ENV=development）不带
          ...(process.env.NODE_ENV === 'production'
            ? { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' }
            : {}),
          // CSP 先以 Report-Only 观察：允许 self + Cloudflare（static.cloudflareinsights.com / cloudflareinsights.com）
          // + Supabase（*.supabase.co 存储与 REST）现有资源域；内联 SSR payload 与 Nuxt 内联脚本需 'unsafe-inline'。
          // 观察期结束、确认无违规上报后再转为强制 CSP。
          'Content-Security-Policy-Report-Only': [
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob: https://*.supabase.co",
            "font-src 'self' data:",
            "connect-src 'self' https://*.supabase.co https://cloudflareinsights.com",
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "object-src 'none'",
          ].join('; '),
        },
      },
      // 分类缓存：静态资源长缓存 immutable；/api/** 一律 no-store；SSR 页面默认不加共享缓存
      '/images/**': { headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
      '/_nuxt/**': { headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
      '/favicon.svg': { headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
      '/robots.txt': { headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
      '/api/**': { headers: { 'Cache-Control': 'no-store' } },
    },
  },
})
