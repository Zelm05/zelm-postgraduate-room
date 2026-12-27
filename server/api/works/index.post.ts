import { getDb } from '../../utils/db'
import { readJsonBody, requireUser } from '../../utils/auth'
import { badRequest, optionalText, requireText } from '../../utils/api'
import { parseFlag, parseTagsArray } from '../../utils/content'
import { createWork } from '~/queries/works'

// POST /api/works —— 添加项目作品（登录；归属固定为当前用户，忽略 body.user_id）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readJsonBody(event)
  const title = requireText(body.title, '标题', 1, 80)
  const description = optionalText(body.description, '描述', 2000)
  const cover = optionalText(body.cover, '封面', 500)
  if (cover && !/^https?:\/\/[^\s]+$/i.test(cover) && !/^[a-zA-Z0-9._\-/]+$/.test(cover)) badRequest('封面需为空、http(s) 地址或站内相对路径')
  if (cover.includes('..')) badRequest('封面需为空、http(s) 地址或站内相对路径')
  const tags = parseTagsArray(body.tags)
  const published = parseFlag(body.published, 'published', 1)
  const is_public = parseFlag(body.is_public, 'is_public', 0)
  const work = await createWork(getDb(event), user.id, { title, description, cover, tags, published, is_public })
  setResponseStatus(event, 201)
  return { data: work }
})
