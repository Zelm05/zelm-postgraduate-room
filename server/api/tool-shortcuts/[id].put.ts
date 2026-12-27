import { getDb } from '../../utils/db'
import { readJsonBody, requireOwner } from '../../utils/auth'
import { notFound, parseIdParam } from '../../utils/api'
import { parseShortcutInput } from '../../utils/shortcutRules'
import { updateToolShortcut } from '~/queries/toolShortcuts'

// PUT /api/tool-shortcuts/:id —— 修改快捷网页（仅站长）
export default defineEventHandler(async (event) => {
  await requireOwner(event)
  const id = parseIdParam(event)
  const input = parseShortcutInput(await readJsonBody(event))
  const item = await updateToolShortcut(getDb(event), id, input)
  if (!item) notFound('快捷网页不存在')
  return { data: item }
})