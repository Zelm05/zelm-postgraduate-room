import { getDb } from '../../utils/db'
import { badRequest, queryString } from '../../utils/api'
import { requireUser } from '../../utils/auth'
import { searchUsersForFriend } from '~/queries/users'

// GET /api/users/search?q= —— 聊天页按昵称搜索并加好友（v5 D-043）：需登录；只返回 id/nickname/avatar_url/signature 与 relation
// 最少 1 字、最长 20 字；最多 10 条；限流见 server/middleware/rate-limit.ts（30/min/uid）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const raw = (queryString(event, 'q') || '').trim().slice(0, 20)
  if (!raw) badRequest('请输入昵称关键词')
  const items = await searchUsersForFriend(getDb(event), user.id, raw)
  return { data: items }
})
