import { getDb } from '../../../../utils/db'
import { assertNotOwner, requireOwner } from '../../../../utils/auth'
import { notFound, parseIdParam } from '../../../../utils/api'
import { deleteUserAccount, getAdminUserBrief } from '~/queries/admin'

// POST /api/admin/users/:id/delete —— 删除用户（仅站长；软删 status='deleted' + 清会话，站长账号不可删）
export default defineEventHandler(async (event) => {
  await requireOwner(event)
  const id = parseIdParam(event)

  const db = getDb(event)
  const target = await getAdminUserBrief(db, id)
  if (!target || target.status === 'deleted') notFound('用户不存在')
  assertNotOwner(target)

  const result = await deleteUserAccount(db, id)
  if (result === 'owner') assertNotOwner(target)
  if (result === 'not_found') notFound('用户不存在')
  return { data: { ok: true, id } }
})
