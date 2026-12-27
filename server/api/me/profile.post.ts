import { getDb } from '../../utils/db'
import { isValidNickname, readJsonBody, requireUser, toPublicUser } from '../../utils/auth'
import { badRequest, conflict, notFound, optionalText } from '../../utils/api'
import { updateUserProfile } from '~/queries/profiles'
import { DEFAULT_AVATAR, isPresetAvatar } from '../../utils/avatarPresets'

// POST /api/me/profile —— 保存当前用户资料（登录；只改本人，字段限定 users 表已有列）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readJsonBody(event)
  const nickname = typeof body.nickname === 'string' ? body.nickname.trim() : ''
  if (!isValidNickname(nickname)) badRequest('昵称需为 1–20 个字符')

  // v8：昵称是登录标识，必须唯一（改名前先查重，冲突返回 409）
  const db = getDb(event)
  const taken = await db.prepare('SELECT id FROM users WHERE nickname = ? AND id <> ? LIMIT 1').bind(nickname, user.id).first<{ id: number }>()
  if (taken) conflict('该昵称已被使用')

  // v9 D-047：头像只接受八选预设路径（非法值 422）
  const rawAvatar = body.avatar_url
  let avatarUrl = DEFAULT_AVATAR as string
  if (rawAvatar !== undefined && rawAvatar !== null && rawAvatar !== '') {
    if (!isPresetAvatar(rawAvatar)) {
      throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: '头像需从八个预设中选择' })
    }
    avatarUrl = rawAvatar
  }
  const bio = optionalText(body.bio, '个人简介', 200)
  const signature = optionalText(body.signature, '个性签名', 60)
  const targetSchool = optionalText(body.target_school, '目标院校', 40)
  const targetMajor = optionalText(body.target_major, '目标专业', 40)

  const updated = await updateUserProfile(db, user.id, {
    nickname,
    avatar_url: avatarUrl,
    bio,
    signature,
    target_school: targetSchool,
    target_major: targetMajor,
  })
  if (!updated) notFound('用户不存在')
  return { data: { user: toPublicUser(updated) } }
})