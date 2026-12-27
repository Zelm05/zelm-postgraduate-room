import { getDb } from '../../utils/db'
import { readJsonBody, requireUser } from '../../utils/auth'
import { requireText } from '../../utils/api'
import { parseDateOnly, parseFlag, parseWeather } from '../../utils/content'
import { createDiary } from '~/queries/diaries'

// POST /api/diaries —— 写一篇日记（登录；归属固定为当前用户，忽略 body.user_id）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readJsonBody(event)
  const title = requireText(body.title, '标题', 1, 80)
  const content = requireText(body.content, '正文', 1, 5000)
  const date = parseDateOnly(body.date)
  const weather = parseWeather(body.weather)
  const published = parseFlag(body.published, 'published', 1)
  const is_public = parseFlag(body.is_public, 'is_public', 0)
  const diary = await createDiary(getDb(event), user.id, { title, content, date, weather, published, is_public })
  setResponseStatus(event, 201)
  return { data: diary }
})
