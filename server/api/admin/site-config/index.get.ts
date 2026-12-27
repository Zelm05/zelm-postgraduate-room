import { getDb } from '../../../utils/db'
import { requireOwner } from '../../../utils/auth'
import { getSiteConfig } from '~/queries/site-config'

// GET /api/admin/site-config —— 站点配置（仅站长）
export default defineEventHandler(async (event) => {
  await requireOwner(event)
  const config = await getSiteConfig(getDb(event))
  return { data: { config } }
})
