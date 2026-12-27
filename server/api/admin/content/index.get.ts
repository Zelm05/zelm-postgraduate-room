import { getDb } from '../../../utils/db'
import { requireAdminOrOwner } from '../../../utils/auth'
import { badRequest, queryInt, queryString } from '../../../utils/api'
import { ADMIN_CONTENT_TYPES, listAdminContentPage, type AdminContentType } from '~/queries/admin'

// GET /api/admin/content?type=posts|comments|diaries|resources|works&q=&page=&pageSize= —— 内容管理列表（站长 + 管理员）
export default defineEventHandler(async (event) => {
  await requireAdminOrOwner(event)
  const raw = queryString(event, 'type') || 'posts'
  if (!(ADMIN_CONTENT_TYPES as readonly string[]).includes(raw)) badRequest('type 不合法')
  const q = queryString(event, 'q')
  const page = queryInt(event, 'page', 1, 1, 100000)
  const pageSize = queryInt(event, 'pageSize', 10, 1, 50)
  const result = await listAdminContentPage(getDb(event), raw as AdminContentType, { q, page, pageSize })
  return { data: { ...result, total: result.total } }
})
