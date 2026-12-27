import { getDb } from '../../utils/db'
import { listToolShortcuts } from '~/queries/toolShortcuts'

// GET /api/tool-shortcuts —— 站长推荐快捷网页（公开读）
export default defineEventHandler(async (event) => {
  const items = await listToolShortcuts(getDb(event))
  return { data: { items } }
})