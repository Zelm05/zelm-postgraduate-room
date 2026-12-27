import { getDb } from '../../utils/db'
import { notFound, parseIdParam } from '../../utils/api'
import { getPublicProfile } from '~/queries/profiles'

// GET /api/users/:id —— 公开名片（游客可读）：只返回公开字段 + 学习数据，不含邮箱 / 密码哈希 / 会话字段
export default defineEventHandler(async (event) => {
  const id = parseIdParam(event)
  const profile = await getPublicProfile(getDb(event), id)
  if (!profile) notFound('用户不存在')
  return { data: profile }
})
