// 限流规则登记表（m14200 阶段 A）：rate-limit.ts 中间件与 route-registry 校验共用同一份数据。
// match.kind='path' 为精确路径；'regex' 为正则源码（对不含 query 的 pathname 执行）。
export interface RateLimitRule {
  id: string
  methods: readonly string[]
  match: { kind: 'path'; value: string } | { kind: 'regex'; source: string }
  windowMs: number
  max: number
  ipMax?: number
  scope: string
}

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE

export const RATE_LIMIT_RULES: readonly RateLimitRule[] = [
  { id: 'auth:register', methods: ['POST'], match: { kind: 'path', value: '/api/auth/register' }, windowMs: HOUR, max: 5, scope: 'auth:register' },
  { id: 'auth:login', methods: ['POST'], match: { kind: 'path', value: '/api/auth/login' }, windowMs: 15 * MINUTE, max: 10, scope: 'auth:login' },
  { id: 'posts:create', methods: ['POST'], match: { kind: 'path', value: '/api/posts' }, windowMs: 10 * MINUTE, max: 20, scope: 'posts:create' },
  { id: 'me:password', methods: ['POST'], match: { kind: 'path', value: '/api/me/password' }, windowMs: 15 * MINUTE, max: 5, scope: 'me:password' },
  { id: 'me:privacy', methods: ['POST'], match: { kind: 'path', value: '/api/me/privacy' }, windowMs: 10 * MINUTE, max: 60, scope: 'me:privacy' },
  { id: 'users:search', methods: ['GET'], match: { kind: 'path', value: '/api/users/search' }, windowMs: MINUTE, max: 30, scope: 'users:search' },
  { id: 'attachments:upload', methods: ['POST'], match: { kind: 'path', value: '/api/attachments' }, windowMs: 10 * MINUTE, max: 20, scope: 'attachments:upload' },
  { id: 'attachments:delete', methods: ['DELETE'], match: { kind: 'regex', source: '^/api/attachments/[^/]+$' }, windowMs: 10 * MINUTE, max: 30, scope: 'attachments:delete' },
  { id: 'posts:pin', methods: ['POST'], match: { kind: 'regex', source: '^/api/posts/[^/]+/pin$' }, windowMs: 10 * MINUTE, max: 60, scope: 'posts:pin' },
  { id: 'tool-shortcuts:write', methods: ['POST', 'PUT', 'DELETE'], match: { kind: 'regex', source: '^/api/tool-shortcuts(?:/[^/]+)?$' }, windowMs: 10 * MINUTE, max: 60, scope: 'tool-shortcuts:write' },
  { id: 'chat:conversation', methods: ['POST'], match: { kind: 'path', value: '/api/conversations' }, windowMs: MINUTE, max: 30, ipMax: 20, scope: 'chat:conversation' },
  { id: 'chat:message', methods: ['POST'], match: { kind: 'regex', source: '^/api/conversations/[^/]+/messages$' }, windowMs: MINUTE, max: 30, ipMax: 20, scope: 'chat:message' },
  // 阶段 1（m14544）：补齐原 28 个未限流写接口的账号维度限流；admin 系列与 logout 保持豁免
  { id: 'content:write', methods: ['POST', 'PUT', 'DELETE'], match: { kind: 'regex', source: '^/api/(?:diaries|resources|works)(?:/[^/]+)?$' }, windowMs: 10 * MINUTE, max: 30, scope: 'content:write' },
  { id: 'comments:write', methods: ['POST'], match: { kind: 'regex', source: '^/api/posts/[^/]+/comments(?:/[^/]+/delete)?$' }, windowMs: 10 * MINUTE, max: 30, scope: 'comments:write' },
  { id: 'reactions:write', methods: ['POST'], match: { kind: 'regex', source: '^/api/posts/[^/]+/(?:like|favorite)$' }, windowMs: MINUTE, max: 60, scope: 'reactions:write' },
  { id: 'friend-requests:write', methods: ['POST'], match: { kind: 'regex', source: '^/api/friend-requests(?:/[^/]+/(?:accept|reject))?$' }, windowMs: 10 * MINUTE, max: 30, scope: 'friend-requests:write' },
  { id: 'friends:remove', methods: ['POST'], match: { kind: 'regex', source: '^/api/friends/[^/]+/remove$' }, windowMs: 10 * MINUTE, max: 30, scope: 'friends:remove' },
  { id: 'blacklist:write', methods: ['POST'], match: { kind: 'regex', source: '^/api/blacklist(?:/[^/]+/remove)?$' }, windowMs: 10 * MINUTE, max: 30, scope: 'blacklist:write' },
  { id: 'notifications:read', methods: ['POST'], match: { kind: 'regex', source: '^/api/notifications/(?:read-all|[^/]+/read)$' }, windowMs: MINUTE, max: 60, scope: 'notifications:read' },
  { id: 'me:profile', methods: ['POST'], match: { kind: 'path', value: '/api/me/profile' }, windowMs: 10 * MINUTE, max: 30, scope: 'me:profile' },
  // 阶段 10（m15996）：账号注销，账号维度 10 分钟 3 次
  { id: 'me:delete', methods: ['POST'], match: { kind: 'path', value: '/api/me/delete' }, windowMs: 10 * MINUTE, max: 3, scope: 'me:delete' },
  // 阶段 6（公告系统）：后台公告写接口（站长 + 管理员），账号维度限流 10 分钟 60 次
  { id: 'admin-announcements:write', methods: ['POST'], match: { kind: 'regex', source: '^/api/admin/announcements(?:/[^/]+/(?:update|delete|toggle))?$' }, windowMs: 10 * MINUTE, max: 60, scope: 'admin-announcements:write' },
  // F4（v11 D-055）：工具云同步与帖子举报
  { id: 'me:tools', methods: ['PUT'], match: { kind: 'path', value: '/api/me/tools' }, windowMs: 10 * MINUTE, max: 60, scope: 'me:tools' },
  { id: 'reports:create', methods: ['POST'], match: { kind: 'path', value: '/api/reports' }, windowMs: 10 * MINUTE, max: 10, scope: 'reports:create' },
]

export function rateLimitRuleMatches(rule: RateLimitRule, pathname: string): boolean {
  if (rule.match.kind === 'path') return pathname === rule.match.value
  return new RegExp(rule.match.source).test(pathname)
}

export function findRateLimitRule(method: string, pathname: string): RateLimitRule | undefined {
  return RATE_LIMIT_RULES.find((rule) => rule.methods.includes(method) && rateLimitRuleMatches(rule, pathname))
}
