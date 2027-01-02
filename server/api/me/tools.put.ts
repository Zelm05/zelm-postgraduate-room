import { getDb } from '../../utils/db'
import { requireUser, readJsonBody } from '../../utils/auth'
import { badRequest } from '../../utils/api'
import { saveUserTools } from '~/queries/f4'
import { TOOL_KEYS } from '~/composables/useToolStore'

// PUT /api/me/tools —— 保存当前用户的工具云同步数据（登录，按工具键白名单 UPSERT）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readJsonBody(event)
  const tools = body.tools as Record<string, unknown> | undefined
  if (!tools || typeof tools !== 'object' || Array.isArray(tools)) badRequest('tools 必须为对象')
  const keys = Object.keys(tools)
  if (!keys.length) badRequest('tools 不能为空')
  const invalid = keys.filter((k) => !(TOOL_KEYS as readonly string[]).includes(k))
  if (invalid.length) badRequest('包含未知工具键：' + invalid.join(', '))
  for (const key of keys) {
    const json = JSON.stringify(tools[key])
    if (json === undefined || json.length > 200000) badRequest('工具数据过大或不可序列化')
  }
  return { data: { items: await saveUserTools(getDb(event), user.id, tools as Record<string, unknown>) } }
})
