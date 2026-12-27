import { getDiaryBySlug } from '../../../queries'
import { getDb } from '../../utils/db'
import { getCurrentUser } from '../../utils/auth'

// 未命中（不存在 / 他人草稿 / 他人私有）统一返回 404，不区分（IA.md §3.3 / D-037）；作者本人可读自己的全部
export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Diary not found' })
  const user = await getCurrentUser(event)
  const diary = await getDiaryBySlug(getDb(event), slug, user?.id ?? null)
  if (!diary) throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Diary not found' })
  return diary
})
