import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { forbidden, notFound, parseIdParam } from '../../utils/api'
import { assertStorageConfigured, deleteObject } from '../../utils/supabaseStorage'

// DELETE /api/attachments/:id —— 删除附件（v6 D-044）：本人或站长；先删存储对象（幂等）再删记录
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = parseIdParam(event)
  const db = getDb(event)
  const row = await db.prepare('SELECT id, owner_id, storage_path FROM attachments WHERE id = ?').bind(id).first<{ id: number; owner_id: number; storage_path: string }>()
  if (!row) notFound('附件不存在')
  if (row.owner_id !== user.id && user.role !== 'owner') forbidden('只能删除自己的附件')
  assertStorageConfigured(event)
  await deleteObject(event, row.storage_path)
  await db.prepare('DELETE FROM attachments WHERE id = ?').bind(id).run()
  return { data: { ok: true, id } }
})
