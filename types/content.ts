// 内容模型与 D1 最小结构类型（前后端共用，不含任何运行时 D1 访问）
export type WeatherCode = 'sunny' | 'cloudy' | 'overcast' | 'rain' | 'windy'
// v4（D-041）：资料科目固定为「政治 / 英语 / 数学 / 专业课」四类（code 保持 ASCII，中文显示名走 site_config.resources.subjects）
export type SubjectCode = 'politics' | 'english' | 'math' | 'major'

export const SUBJECT_CODES: SubjectCode[] = ['politics', 'english', 'math', 'major']

// v3 V2（D-037）：内容列表页视图 —— 我的空间（仅自己的全部内容）/ 公开广场（全站公开精选）
export type ContentScope = 'mine' | 'public'

export interface NavConfigEntry {
  key: string
  label: string
  // 兼容旧种子遗留字段；渲染一律忽略，路径由 ROUTES[key] 派生
  to?: string
}

export interface SubjectOption {
  value: SubjectCode
  label: string
  order: number
}

export interface WeatherOption {
  value: WeatherCode
  label: string
  emoji: string
}

// getSiteConfig 返回的扁平配置（键与 site_config.config_key 一致，json 值已解析）
export interface SiteConfig {
  'site.title': string
  'site.slogan': string
  'site.description': string
  'nav.items': NavConfigEntry[]
  'home.hero.subtitle': string
  'home.hero.note': string
  'home.hero.slogans': string[]
  'resources.subjects': SubjectOption[]
  'weather': WeatherOption[]
  // 首页倒计时日期（缺省走代码默认值）
  'home.countdown.date': string
}

// 认证用户（GET /api/auth/me 的 data.user；不含任何密码/令牌字段）
export interface AuthUser {
  id: number
  email: string
  nickname: string
  avatar_url: string
  bio: string
  signature: string
  target_school: string
  target_major: string
  role: 'owner' | 'admin' | 'user'
  status: 'active' | 'banned' | 'deleted'
  created_at: string
  last_login_at: string | null
}

// 列表项：content 为去 Markdown 的纯文本摘要（首页 60 字 / 列表 80 字），详情才返回全文
export interface DiarySummary {
  id: number
  title: string
  date: string
  weather: WeatherCode
  slug: string
  content: string
  // v3 V2（D-037）：归属与可见性
  user_id: number
  published: number
  is_public: number
}

export interface DiaryDetail extends DiarySummary {
  created_at: string
}

export interface ResourceItem {
  id: number
  subject: SubjectCode
  title: string
  tags: string[]
  url: string
  created_at: string
  user_id: number
  published: number
  is_public: number
}

export interface WorkItem {
  id: number
  title: string
  description: string
  tags: string[]
  cover: string
  created_at: string
  user_id: number
  published: number
  is_public: number
}

// v4（D-041）：公共空间「公开内容」聚合流 —— diaries / resources / works 三表 is_public=1 AND published=1
export type PublicFeedKind = 'diary' | 'resource' | 'work'

export type PublicFeedItem =
  | { kind: 'diary'; id: number; created_at: string; diary: DiarySummary }
  | { kind: 'resource'; id: number; created_at: string; resource: ResourceItem }
  | { kind: 'work'; id: number; created_at: string; work: WorkItem }

export interface PublicFeedPage {
  items: PublicFeedItem[]
  page: number
  pageSize: number
  total: number
  hasMore: boolean
}

// D1 binding 的最小结构类型（仅 queries/ 与 server/utils/db.ts 使用；不引入 @cloudflare/workers-types）
export interface D1RunResult {
  success?: boolean
  meta?: { last_row_id?: number; changes?: number }
}

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success?: boolean }>
  first<T = Record<string, unknown>>(): Promise<T | null>
  run(): Promise<D1RunResult>
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike
  /** D1 batch：多条语句在同一事务内执行（v3 V4 改邮箱用） */
  batch(statements: D1PreparedStatementLike[]): Promise<unknown[]>
}

// ── 公共空间（v2 R6 / D-030）：与 queries/posts.ts 的数据形状一一对应 ─────────────────────
export interface PostAuthor {
  id: number
  nickname: string
  avatar_url: string
  target_school: string
  target_major: string
  bio: string
}

export interface PostListItem {
  id: number
  title: string
  excerpt: string
  tags: string[]
  cover: string
  author: PostAuthor
  like_count: number
  comment_count: number
  favorite_count: number
  view_count: number
  created_at: string
  pinned: boolean
  liked: boolean
  favorited: boolean
}

export interface PostDetail extends PostListItem {
  content: string
  updated_at: string
}

export interface PostCommentItem {
  id: number
  content: string
  created_at: string
  author: Pick<PostAuthor, 'id' | 'nickname' | 'avatar_url'>
  is_mine: boolean
}

// ── 好友 / 私信 / 通知（v2 R7 / D-031）：与 queries/friends|messages|notifications 的数据形状一一对应 ──────────
export interface FriendUser {
  id: number
  nickname: string
  avatar_url: string
  target_school: string
  target_major: string
  signature: string
}

export interface FriendItem {
  friendship_id: number
  user: FriendUser
  created_at: string
}

export interface FriendRequestItem {
  id: number
  message: string
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled'
  created_at: string
  updated_at: string
  from_user: FriendUser
  to_user: FriendUser
  direction: 'incoming' | 'outgoing'
}

export interface ChatUser {
  id: number
  nickname: string
  avatar_url: string
}

export interface ConversationItem {
  id: number
  pair_key: string
  created_by: number
  last_message_id: number | null
  last_message_at: string | null
  created_at: string
  updated_at: string
  last_message: { id: number; body: string; sender_id: number; created_at: string } | null
  peer: ChatUser | null
  unread_count: number
  is_virtual?: boolean
}

export interface MessageItem {
  id: number
  conversation_id: number
  sender_id: number
  body: string
  type: 'text' | 'system'
  created_at: string
  read_at: string | null
  is_mine: boolean
}

export type NotificationType = 'friend_request' | 'friend_accepted' | 'comment' | 'like' | 'favorite' | 'system' | 'admin'

export interface NotificationActor {
  id: number
  nickname: string
  avatar_url: string
}

export interface NotificationItem {
  id: number
  type: NotificationType
  title: string
  content: string
  link: string
  is_read: boolean
  created_at: string
  actor: NotificationActor | null
}


// ── 个人主页 / 设置 / 勋章 / 黑名单（v2 R8 / D-032）────────────────────────
export interface UserStats {
  post_count: number
  friend_count: number
  badge_count: number
}

// v9 D-047 隐私四开关
export interface UserPrivacy {
  show_profile: boolean
  show_diaries: boolean
  show_resources: boolean
  show_works: boolean
}

// GET /api/users/:id 公开名片（白名单字段：绝不含 email / password_* / 会话信息 / last_login_at）
export interface PublicUserProfile {
  id: number
  nickname: string
  avatar_url: string
  bio: string
  signature: string
  target_school: string
  target_major: string
  created_at: string
  stats: UserStats
  privacy: UserPrivacy
}

export interface BadgeItem {
  id: number
  code: string
  name: string
  description: string
  icon: string
  condition_type: 'manual' | 'checkin_streak' | 'post_count' | 'like_received'
  condition_value: number
  sort_order: number
  earned: boolean
  awarded_at: string | null
}

export interface BlacklistItem {
  id: number
  target: FriendUser
  reason: string
  created_at: string
}

// ── v2 R9 管理后台（D-033）──────────────────────────────────────────────

export type AdminContentType = 'posts' | 'comments' | 'diaries' | 'resources' | 'works'

export interface AdminUserItem {
  id: number
  email: string
  nickname: string
  avatar_url: string
  role: 'owner' | 'admin' | 'user'
  status: 'active' | 'banned' | 'deleted'
  created_at: string
  last_login_at: string | null
  post_count: number
}

export interface AdminUserListResult {
  items: AdminUserItem[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

export interface AdminContentItem {
  id: number
  type: AdminContentType
  title: string
  excerpt: string
  author: string
  status: string
  created_at: string
  meta: string
}

export interface AdminContentListResult {
  items: AdminContentItem[]
  total: number
  page?: number
  pageSize?: number
  hasMore?: boolean
}

// 站点配置可写白名单键（与 constants/admin.ts 的 SITE_CONFIG_FIELDS 对应）
export type SiteConfigFieldKey =
  | 'site.title'
  | 'site.slogan'
  | 'site.description'
  | 'home.hero.subtitle'
  | 'home.hero.note'
  | 'home.hero.slogans'
  | 'home.countdown.date'
  | 'nav.items'

// POST /api/admin/site-config 的 config 载荷（白名单键）
// 公告卡条目（GET /api/announcements；沿用 announcements 表）
export interface AnnouncementItem {
  id: number
  title: string
  content: string
  pinned: boolean
  created_at: string
}

// 第一阶段公告管理（阶段 6）：GET /api/admin/announcements 列表条目（含停用）
export interface AnnouncementAdminItem extends AnnouncementItem {
  active: boolean
  author_id: number
  updated_at: string
}


export interface SiteConfigSavePayload {
  'site.title': string
  'site.slogan': string
  'site.description': string
  'home.hero.subtitle': string
  'home.hero.note': string
  'home.hero.slogans': string[]
  'home.countdown.date': string
  'nav.items': Array<{ key: string; label: string }>
}
