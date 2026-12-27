import { getDb } from '../../utils/db'
import { readJsonBody, requireUser } from '../../utils/auth'
import { badRequest, requireText } from '../../utils/api'
import { isSafeContentUrl, parseFlag, parseSubject, parseTagsArray } from '../../utils/content'
import { createResource } from '~/queries/resources'

// POST /api/resources —— 添加资料（登录；归属固定为当前用户，忽略 body.user_id）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readJsonBody(event)
  const subject = parseSubject(body.subject)
  const title = requireText(body.title, '标题', 1, 80)
  const url = requireText(body.url, '链接', 1, 500)
  if (!isSafeContentUrl(url)) badRequest('链接需为 http(s) 地址或站内相对路径')
  const tags = parseTagsArray(body.tags)
  const published = parseFlag(body.published, 'published', 1)
  const is_public = parseFlag(body.is_public, 'is_public', 0)
  const item = await createResource(getDb(event), user.id, { subject, title, url, tags, published, is_public })
  setResponseStatus(event, 201)
  return { data: item }
})
