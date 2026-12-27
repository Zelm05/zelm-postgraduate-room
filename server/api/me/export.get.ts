import { setResponseHeader } from 'h3'
import { getDb } from '../../utils/db'
import { requireUser } from '../../utils/auth'
import { collectUserExport } from '~/queries/account'

// GET /api/me/export（阶段 10 m15996）—— 导出当前用户自己的数据（JSON 附件下载）
// 只包含公开资料 + diaries/resources/works + posts/comments + tool_shortcuts + notifications；
// 不包含 sessions、token_hash、password_hash、password_salt 或其他用户数据；空集合返回空数组。
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const data = await collectUserExport(getDb(event), user.id)
  const stamp = new Date().toISOString().slice(0, 10)
  setResponseHeader(event, 'Content-Type', 'application/json; charset=utf-8')
  setResponseHeader(event, 'Content-Disposition', 'attachment; filename="zelm-export-' + stamp + '.json"')
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return data
})
