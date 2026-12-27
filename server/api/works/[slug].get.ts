import { getWorkBySlug } from '../../../queries'
import { getDb } from '../../utils/db'
import { getCurrentUser } from '../../utils/auth'

// 未命中（不存在、非正整数、他人草稿/私有）统一返回 404（IA.md §3.3 / D-019 / D-037）；作者本人可读自己的全部
export default defineEventHandler(async (event) => {
  // 同目录同时存在 [slug].get.ts 与 [id].put/delete.ts，Nitro 可能把参数名归一为 id，两个都取
  const slug = getRouterParam(event, 'slug') ?? getRouterParam(event, 'id')
  if (!slug) throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Work not found' })
  const user = await getCurrentUser(event)
  const work = await getWorkBySlug(getDb(event), slug, user?.id ?? null)
  if (!work) throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Work not found' })
  return work
})
