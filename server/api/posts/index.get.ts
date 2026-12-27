import { getDb } from '../../utils/db'
import { getCurrentUser } from '../../utils/auth'
import { badRequest, queryInt, queryString } from '../../utils/api'
import { listPosts, POST_SORTS, POST_TABS, type PostSort, type PostTab } from '~/queries/posts'

// GET /api/posts?tab=latest|hot|mine&sort=latest|hot&page=1&pageSize=10（v6 D-044，阶段 10 收敛）
// tab 只接受 latest / hot / mine；旧槽位 tab=public 已移除（阶段 10），传它返回 400 —— 公开内容聚合流走 /api/public-feed。
// tab=hot 默认 sort=hot；tab=latest 默认 sort=latest；显式 sort 覆盖默认。listPosts 不提供 q/tag 关键词过滤。
export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event)
  const rawTab = queryString(event, 'tab') || 'latest'
  if (!POST_TABS.includes(rawTab as PostTab)) badRequest('tab 不合法')
  const tab = rawTab as PostTab
  if (tab === 'mine' && !user) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: '请先登录' })
  }
  const rawSort = queryString(event, 'sort')
  if (rawSort && !POST_SORTS.includes(rawSort as PostSort)) badRequest('sort 不合法')
  const sort = (rawSort as PostSort) || (tab === 'hot' ? 'hot' : 'latest')
  const page = queryInt(event, 'page', 1, 1, 100000)
  const pageSize = queryInt(event, 'pageSize', 10, 1, 50)
  const data = await listPosts(getDb(event), { tab, sort, viewerId: user?.id ?? null, page, pageSize })
  return { data }
})
