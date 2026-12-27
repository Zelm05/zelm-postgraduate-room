// 公共空间前端常量（v6 D-044）：tab 收敛为 最新 / 最热 / 公开内容 / 我的；排序档 latest/hot；每页 10 条真页码翻页
export const POST_TAB_KEYS = ['latest', 'hot', 'public', 'mine'] as const
export type PostTabKey = (typeof POST_TAB_KEYS)[number]

export const POST_TAB_LABELS: Record<PostTabKey, string> = {
  latest: '最新',
  hot: '最热',
  public: '公开内容',
  mine: '我的',
}

// 需要登录的 tab（未登录时不发请求，显示引导登录的 C-1 空态）
export const POST_AUTH_TAB_KEYS: readonly PostTabKey[] = ['mine']

// 公开内容聚合 tab：走 GET /api/public-feed（diaries / resources / works 三表公开内容）
export const PUBLIC_FEED_TAB: PostTabKey = 'public'
export const PUBLIC_FEED_PAGE_SIZE = 10

export const POST_PAGE_SIZE = 10
export const POST_TITLE_MAX = 80
export const POST_CONTENT_MAX = 5000
export const POST_COMMENT_MAX = 1000

export function isPostTabKey(value: unknown): value is PostTabKey {
  return typeof value === 'string' && (POST_TAB_KEYS as readonly string[]).includes(value)
}
