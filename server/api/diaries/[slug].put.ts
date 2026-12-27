import { getDb } from '../../utils/db'
import { readJsonBody, requireUser } from '../../utils/auth'
import { forbidden, notFound, requireText } from '../../utils/api'
import { parseDateOnly, parseFlag, parseWeather } from '../../utils/content'
import { getDiaryBySlug, updateDiary } from '~/queries/diaries'

// PUT /api/diaries/:slug —— 作者本人更新（未登录 401；非作者 403；不存在 404）；可单独切 is_public / published
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const slug = getRouterParam(event, 'slug')
  if (!slug) notFound('日记不存在')
  const db = getDb(event)
  const current = await getDiaryBySlug(db, slug, user.id)
  if (!current) {
    // 区分「不存在」与「属于他人」：查询层不带 viewer 时也找不到他人私有，需用带 owner 的判定
    const owned = await db.prepare('SELECT id, user_id FROM diaries WHERE slug = ?').bind(slug).first<{ id: number; user_id: number }>()
    if (!owned) notFound('日记不存在')
    if (owned.user_id !== user.id) forbidden('只能编辑自己的日记')
  }
  const body = await readJsonBody(event)
  const input = {
    title: body.title === undefined ? current!.title : requireText(body.title, '标题', 1, 80),
    content: body.content === undefined ? current!.content : requireText(body.content, '正文', 1, 5000),
    date: body.date === undefined ? current!.date : parseDateOnly(body.date),
    weather: body.weather === undefined ? current!.weather : parseWeather(body.weather),
    published: parseFlag(body.published, 'published', (current!.published === 1 ? 1 : 0)),
    is_public: parseFlag(body.is_public, 'is_public', (current!.is_public === 1 ? 1 : 0)),
  }
  const result = await updateDiary(db, slug, user.id, input)
  if (result.status === 'not_found') notFound('日记不存在')
  if (result.status === 'forbidden') forbidden('只能编辑自己的日记')
  return { data: result.data }
})
