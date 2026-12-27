// m14200 阶段 C：静态页面 sitemap（26 个 pages 文件中 4 个动态路由 [id]/[slug]/[userId] 不列，余 22 个静态路由）
// 阶段 5：不读 D1，只输出 22 条静态路由；动态路由（帖子/日记/作品/用户主页）待公开内容接口就绪后按条件纳入，避免列出发私密或空内容。
const SITE_ORIGIN = 'https://luminae.dpdns.org'

const STATIC_ROUTES = [
  '/',
  '/community',
  '/community/new',
  '/chat',
  '/notifications',
  '/me',
  '/me/badges',
  '/settings',
  '/admin',
  '/admin/content',
  '/admin/site-config',
  '/admin/users',
  '/study-room/life',
  '/study-room/resources',
  '/study-room/works',
  '/tools',
  '/tools/pomodoro',
  '/tools/stopwatch',
  '/tools/todo',
  '/tools/week-plan',
  '/tools/breathing',
  '/tools/countdown',
] as const

export default defineEventHandler((event) => {
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...STATIC_ROUTES.map((path) => '  <url><loc>' + SITE_ORIGIN + path + '</loc></url>'),
    '</urlset>',
    '',
  ].join('\n')
  setResponseHeader(event, 'content-type', 'application/xml; charset=utf-8')
  setResponseHeader(event, 'cache-control', 'public, max-age=3600')
  return body
})
