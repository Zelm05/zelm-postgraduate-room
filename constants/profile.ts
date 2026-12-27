// 页面层常量：个人资料（与 queries/* 取值对齐；页面与组件不直接 import 查询运行时模块）
export const PROFILE_NICKNAME_MAX = 20
export const PROFILE_BIO_MAX = 200
export const PROFILE_SIGNATURE_MAX = 60
export const PROFILE_AVATAR_MAX = 300
export const PROFILE_TARGET_MAX = 40

// v9 D-047：八选预设头像（注册与设置共用；服务端白名单同源）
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

