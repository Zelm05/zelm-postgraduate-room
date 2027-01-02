// 写接口白名单登记表（m14200 阶段 A 抽出，供中间件与 route-registry 对账测试共用）。
// 认证写路由：只允许表内方法（含 GET 在内其余方法一律 405 + Allow）
export const AUTH_WRITE_ROUTES: Record<string, string[]> = {
  '/api/auth/register': ['POST'],
  '/api/auth/login': ['POST'],
  '/api/auth/logout': ['POST'],
}

// 业务写路由登记表（R5）：路径模板 :param 匹配单个路径段（非数字由处理器返回 400）
export const WRITE_ROUTE_TEMPLATES: Array<{ method: string; path: string }> = [
  // 帖子
  { method: 'POST', path: '/api/posts' },
  { method: 'POST', path: '/api/posts/:id/like' },
  { method: 'POST', path: '/api/posts/:id/favorite' },
  { method: 'POST', path: '/api/posts/:id/comments' },
  { method: 'POST', path: '/api/posts/:id/comments/:commentId/delete' },
  // 站长置顶（v6 D-044）
  { method: 'POST', path: '/api/posts/:id/pin' },
  // 好友
  { method: 'POST', path: '/api/friend-requests' },
  { method: 'POST', path: '/api/friend-requests/:id/accept' },
  { method: 'POST', path: '/api/friend-requests/:id/reject' },
  { method: 'POST', path: '/api/friends/:id/remove' },
  // 私信
  { method: 'POST', path: '/api/conversations' },
  { method: 'POST', path: '/api/conversations/:id/messages' },
  // 通知
  { method: 'POST', path: '/api/notifications/:id/read' },
  { method: 'POST', path: '/api/notifications/read-all' },
  // 个人资料 / 黑名单（v2 R8）
  { method: 'POST', path: '/api/me/profile' },
  // 隐私四开关（v9 D-047）
  { method: 'POST', path: '/api/me/privacy' },
  // 账号安全（v3 V4 / D-039；v7 改邮箱改人机验证）：改密码 / 改邮箱
  { method: 'POST', path: '/api/me/password' },
  { method: 'POST', path: '/api/blacklist' },
  { method: 'POST', path: '/api/blacklist/:id/remove' },
  // 个人空间三类内容（v3 V2 / D-037）
  { method: 'POST', path: '/api/diaries' },
  { method: 'PUT', path: '/api/diaries/:slug' },
  { method: 'DELETE', path: '/api/diaries/:slug' },
  { method: 'POST', path: '/api/resources' },
  { method: 'PUT', path: '/api/resources/:id' },
  { method: 'DELETE', path: '/api/resources/:id' },
  { method: 'POST', path: '/api/works' },
  { method: 'PUT', path: '/api/works/:id' },
  { method: 'DELETE', path: '/api/works/:id' },
  // 附件上传（v6 D-044：Supabase Storage）
  { method: 'POST', path: '/api/attachments' },
  { method: 'DELETE', path: '/api/attachments/:id' },
  // 账号注销（阶段 10）
  { method: 'POST', path: '/api/me/delete' },
  // 站长推荐快捷网页（v6 D-044）
  { method: 'POST', path: '/api/tool-shortcuts' },
  { method: 'PUT', path: '/api/tool-shortcuts/:id' },
  { method: 'DELETE', path: '/api/tool-shortcuts/:id' },
  // 管理后台（v2 R9）
  { method: 'POST', path: '/api/admin/users/:id/role' },
  { method: 'POST', path: '/api/admin/users/:id/status' },
  { method: 'POST', path: '/api/admin/users/:id/delete' },
  { method: 'POST', path: '/api/admin/content/:id/delete' },
  { method: 'POST', path: '/api/admin/site-config' },
  // 公告管理（阶段 6）
  { method: 'POST', path: '/api/admin/announcements' },
  { method: 'POST', path: '/api/admin/announcements/:id/update' },
  { method: 'POST', path: '/api/admin/announcements/:id/delete' },
  { method: 'POST', path: '/api/admin/announcements/:id/toggle' },
  // F4（v11 D-055）：工具云同步 / 举报 / 举报审核
  { method: 'PUT', path: '/api/me/tools' },
  { method: 'POST', path: '/api/reports' },
  { method: 'POST', path: '/api/admin/reports/:id/status' },
]

/** 模板 → 正则（:param 匹配一个非 / 段）；纯函数，无 Node API，供中间件与测试共用 */
export function compileRouteTemplate(template: string): RegExp {
  const source = template
    .split('/')
    .map((segment) => (segment.startsWith(':') ? '[^/]+' : segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    .join('/')
  return new RegExp('^' + source + '$')
}
