import { getDb } from '../../../../utils/db'
import { assertNotOwner, readJsonBody, requireOwner } from '../../../../utils/auth'
import { badRequest, notFound, parseIdParam } from '../../../../utils/api'
import { getAdminUserBrief, updateUserStatus } from '~/queries/admin'

// POST /api/admin/users/:id/status —— 禁用 / 启用（仅站长；禁用会清空该用户全部会话）
export default defineEventHandler(async (event) => {
  await requireOwner(event)
  const id = parseIdParam(event)
  const body = await readJsonBody(event)
  const status = body.status
  if (status !== 'active' && status !== 'banned') badRequest('status 只能为 active 或 banned')

  const db = getDb(event)
  const target = await getAdminUserBrief(db, id)
  if (!target || target.status === 'deleted') notFound('用户不存在')
  assertNotOwner(target)

  const result = await updateUserStatus(db, id, status)
  if (result === 'owner') assertNotOwner(target)
  if (result === 'not_found') notFound('用户不存在')
  return { data: { ok: true, id, status } }
})
