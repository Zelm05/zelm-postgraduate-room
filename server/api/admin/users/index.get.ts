import { getDb } from '../../../utils/db'
import { requireAdminOrOwner } from '../../../utils/auth'
import { queryInt, queryString } from '../../../utils/api'
import { listAdminUsers } from '~/queries/admin'

// GET /api/admin/users —— 用户列表（站长 + 管理员只读查看；owner 才可后续操作）
export default defineEventHandler(async (event) => {
  await requireAdminOrOwner(event)
  const q = queryString(event, 'q')
  const page = queryInt(event, 'page', 1, 1, 100000)
  const pageSize = queryInt(event, 'pageSize', 10, 1, 50)
  const result = await listAdminUsers(getDb(event), { q, page, pageSize })
  return { data: result }
})
