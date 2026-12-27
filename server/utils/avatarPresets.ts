// v9 D-047：八选预设头像白名单（注册与资料保存共用；与 constants/profile.ts 同源）
export const AVATAR_PRESETS = [
  '/images/avatars/avatar-1.svg',
  '/images/avatars/avatar-2.svg',
  '/images/avatars/avatar-3.svg',
  '/images/avatars/avatar-4.svg',
  '/images/avatars/avatar-5.svg',
  '/images/avatars/avatar-6.svg',
  '/images/avatars/avatar-7.svg',
  '/images/avatars/avatar-8.svg',
] as const

export const DEFAULT_AVATAR = AVATAR_PRESETS[0]

export function isPresetAvatar(value: unknown): value is (typeof AVATAR_PRESETS)[number] {
  return typeof value === 'string' && (AVATAR_PRESETS as readonly string[]).includes(value)
}
