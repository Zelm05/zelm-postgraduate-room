import { createError } from 'h3'
import { getCurrentUser } from '../../utils/auth'

// GET /api/auth/me：从 cookie 解会话返回当前用户；未登录返回 401
export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event)
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: '未登录' })
  }
  return { data: { user } }
})
