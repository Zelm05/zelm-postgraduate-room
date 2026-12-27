import { getDb } from '../../utils/db'
import { readJsonBody, requireOwner } from '../../utils/auth'
import { parseShortcutInput } from '../../utils/shortcutRules'
import { createToolShortcut } from '~/queries/toolShortcuts'

// POST /api/tool-shortcuts —— 新增快捷网页（仅站长）
export default defineEventHandler(async (event) => {
  const user = await requireOwner(event)
  const input = parseShortcutInput(await readJsonBody(event))
  const item = await createToolShortcut(getDb(event), { ...input, createdBy: user.id })
  return { data: item }
})