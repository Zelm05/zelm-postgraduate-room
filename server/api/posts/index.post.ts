import { getDb } from '../../utils/db'
import { readJsonBody, requireUser } from '../../utils/auth'
import { badRequest, optionalText, requireText } from '../../utils/api'
import { createPost } from '~/queries/posts'

// POST /api/posts —— 发帖（登录）{ title, content, tags?, cover? }
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readJsonBody(event)
  const title = requireText(body.title, '标题', 1, 80)
  const content = requireText(body.content, '正文', 1, 5000)
  const cover = optionalText(body.cover, '封面', 300)

  let tags: string[] = []
  if (Array.isArray(body.tags)) {
    tags = body.tags.filter((t): t is string => typeof t === 'string').map((t) => t.trim()).filter(Boolean)
  } else if (typeof body.tags === 'string') {
    tags = body.tags.split(/[,，\s]+/).map((t) => t.trim()).filter(Boolean)
  } else if (body.tags !== undefined && body.tags !== null) {
    badRequest('tags 格式不正确')
  }
  tags = Array.from(new Set(tags.map((t) => t.slice(0, 20)))).slice(0, 8)
  if (tags.some((t) => Array.from(t).length > 20)) badRequest('单个标签不能超过 20 个字符')

  const post = await createPost(getDb(event), user.id, { title, content, tags, cover })
  setResponseStatus(event, 201)
  return { data: post }
})
