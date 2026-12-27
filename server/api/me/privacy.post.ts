import { getDb } from '../../utils/db'
import { readJsonBody, requireUser } from '../../utils/auth'
import { badRequest } from '../../utils/api'
import { updateUserPrivacy } from '~/queries/profiles'
import type { UserPrivacy } from '~/types/content'

function boolOf(value: unknown, name: string): boolean {
  if (typeof value !== 'boolean') throw badRequest(name + ' 需为布尔值')
  return value
}

// POST /api/me/privacy —— 保存隐私四开关（v9 D-047；整组提交）
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readJsonBody(event)
  const privacy: UserPrivacy = {
    show_profile: boolOf(body.show_profile, 'show_profile'),
    show_diaries: boolOf(body.show_diaries, 'show_diaries'),
    show_resources: boolOf(body.show_resources, 'show_resources'),
    show_works: boolOf(body.show_works, 'show_works'),
  }
  const updated = await updateUserPrivacy(getDb(event), user.id, privacy)
  if (!updated) badRequest('用户不存在')
  return { data: { privacy: updated } }
})
