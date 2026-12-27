import { getDb } from '../../utils/db'
import { readJsonBody, requireUser } from '../../utils/auth'
import { badRequest, forbidden, notFound, optionalText, parseIdParam, requireText } from '../../utils/api'
import { parseFlag, parseTagsArray } from '../../utils/content'
import { getWorkBySlug, updateWork } from '~/queries/works'

// PUT /api/works/:id —— 作者本人更新（未登录 401；非作者 403；不存在 404）；可单独切 is_public / published
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = parseIdParam(event)
  const db = getDb(event)
  const current = await getWorkBySlug(db, String(id), user.id)
  if (!current) {
    const owned = await db.prepare('SELECT id, user_id FROM works WHERE id = ?').bind(id).first<{ id: number; user_id: number }>()
    if (!owned) notFound('项目作品不存在')
    if (owned.user_id !== user.id) forbidden('只能编辑自己的项目作品')
  }
  const body = await readJsonBody(event)
  const cover = body.cover === undefined ? current!.cover : optionalText(body.cover, '封面', 500)
  if (cover && !/^https?:\/\/[^\s]+$/i.test(cover) && !/^[a-zA-Z0-9._\-/]+$/.test(cover)) badRequest('封面需为空、http(s) 地址或站内相对路径')
  if (cover.includes('..')) badRequest('封面需为空、http(s) 地址或站内相对路径')
  const input = {
    title: body.title === undefined ? current!.title : requireText(body.title, '标题', 1, 80),
    description: body.description === undefined ? current!.description : optionalText(body.description, '描述', 2000),
    cover,
    tags: body.tags === undefined ? current!.tags : parseTagsArray(body.tags),
    published: parseFlag(body.published, 'published', (current!.published === 1 ? 1 : 0)),
    is_public: parseFlag(body.is_public, 'is_public', (current!.is_public === 1 ? 1 : 0)),
  }
  const result = await updateWork(db, id, user.id, input)
  if (result.status === 'not_found') notFound('项目作品不存在')
  if (result.status === 'forbidden') forbidden('只能编辑自己的项目作品')
  return { data: result.data }
})
