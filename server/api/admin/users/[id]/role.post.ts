import { getDb } from '../../../../utils/db'
import { assertNotOwner, readJsonBody, requireOwner } from '../../../../utils/auth'
import { badRequest, notFound, parseIdParam } from '../../../../utils/api'
import { getAdminUserBrief, updateUserRole } from '~/queries/admin'

// POST /api/admin/users/:id/role —— 改角色（仅站长；目标只能是 user / admin，站长账号不可变更）
export default defineEventHandler(async (event) => {
  await requireOwner(event)
  const id = parseIdParam(event)
  const body = await readJsonBody(event)
  const role = body.role
  if (role !== 'user' && role !== 'admin') badRequest('role 只能为 user 或 admin')

  const db = getDb(event)
  const target = await getAdminUserBrief(db, id)
  if (!target || target.status === 'deleted') notFound('用户不存在')
  assertNotOwner(target)

  const result = await updateUserRole(db, id, role)
  if (result === 'owner') assertNotOwner(target)
  if (result === 'not_found') notFound('用户不存在')
  return { data: { ok: true, id, role } }
})
