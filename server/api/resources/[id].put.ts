import { getDb } from '../../utils/db'
import { readJsonBody, requireUser } from '../../utils/auth'
import { badRequest, forbidden, notFound, requireText } from '../../utils/api'
import { isSafeContentUrl, parseFlag, parseSubject, parseTagsArray } from '../../utils/content'
import { getResourceById, updateResource } from '~/queries/resources'
import { parseIdParam } from '../../utils/api'

// PUT /api/resources/:id —— 作者本人更新（未登录 401；非作者 403；不存在 404）；可单独切 is_public / published
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = parseIdParam(event)
  const db = getDb(event)
  const current = await getResourceById(db, id, user.id)
  if (!current) {
    const owned = await db.prepare('SELECT id, user_id FROM resources WHERE id = ?').bind(id).first<{ id: number; user_id: number }>()
    if (!owned) notFound('资料不存在')
    if (owned.user_id !== user.id) forbidden('只能编辑自己的资料')
  }
  const body = await readJsonBody(event)
  const url = body.url === undefined ? current!.url : requireText(body.url, '链接', 1, 500)
  if (!isSafeContentUrl(url)) badRequest('链接需为 http(s) 地址或站内相对路径')
  const input = {
    subject: body.subject === undefined ? current!.subject : parseSubject(body.subject),
    title: body.title === undefined ? current!.title : requireText(body.title, '标题', 1, 80),
    url,
    tags: body.tags === undefined ? current!.tags : parseTagsArray(body.tags),
    published: parseFlag(body.published, 'published', (current!.published === 1 ? 1 : 0)),
    is_public: parseFlag(body.is_public, 'is_public', (current!.is_public === 1 ? 1 : 0)),
  }
  const result = await updateResource(db, id, user.id, input)
  if (result.status === 'not_found') notFound('资料不存在')
  if (result.status === 'forbidden') forbidden('只能编辑自己的资料')
  return { data: result.data }
})
