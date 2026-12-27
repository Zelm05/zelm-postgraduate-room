import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { badRequest } from '../../utils/api'

// GET /api/me/privacy —— 当前用户隐私四开关（v9 D-047）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const row = await getDb(event)
    .prepare('SELECT show_profile, show_diaries, show_resources, show_works FROM users WHERE id = ?')
    .bind(user.id)
    .first<{ show_profile: number; show_diaries: number; show_resources: number; show_works: number }>()
  if (!row) badRequest('用户不存在')
  return {
    data: {
      privacy: {
        show_profile: row.show_profile !== 0,
        show_diaries: row.show_diaries !== 0,
        show_resources: row.show_resources !== 0,
        show_works: row.show_works !== 0,
      },
    },
  }
})
