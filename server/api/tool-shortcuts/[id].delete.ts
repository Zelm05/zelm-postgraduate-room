import { getDb } from '../../utils/db'
import { requireOwner } from '../../utils/auth'
import { notFound, parseIdParam } from '../../utils/api'
import { deleteToolShortcut } from '~/queries/toolShortcuts'

// DELETE /api/tool-shortcuts/:id —— 删除快捷网页（仅站长）
export default defineEventHandler(async (event) => {
  await requireOwner(event)
  const id = parseIdParam(event)
  const ok = await deleteToolShortcut(getDb(event), id)
  if (!ok) notFound('快捷网页不存在')
  return { data: { ok: true, id } }
})