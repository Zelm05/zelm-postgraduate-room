# Zelm Postgraduate Room · 信息架构（IA）

> 阶段：v10 + 阶段 1–10 框架层加固 + F4 页面扩展（本地完成，未部署）
> 文档版本：v4.1（F4 同步：/me/favorites、/admin/reports、/admin/dashboard 与工具云同步入口）
> 状态：v10 已上线（2026-12-25，Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）；阶段 1–10 仅本地验证，未部署
> 相关文档：[PROJECT_BRIEF](./PROJECT_BRIEF.md) · [DATABASE](./DATABASE.md) · [DESIGN_SYSTEM](./DESIGN_SYSTEM.md) · [DECISIONS](./DECISIONS.md) · [PROGRESS](./PROGRESS.md)

## 1. 原则

1. **内容与社区同站**：原内容站（生活记录 / 资料库 / 项目作品）挂在 `ROUTE_PREFIX = '/study-room'` 下；社区功能（公共空间 / 私信 / 通知 / 我的 / 设置 / 管理后台）走顶层短路径（v5 起时光胶囊、情绪树洞已下线），扁平易记。
2. **公开可读，互动需登录**：访客可读公开内容——三类内容设为公开（`published=1 AND is_public=1`）后统一出现在公共空间的「公开内容」tab；写操作、个人页、好友申请、私信、通知需登录。
3. **状态先于数据**：每个数据区块独立三态（加载 / 空 / 错误），优先级固定为 **错误 > 空 > 骨架 > 内容**。
4. **入口唯一**：同一内容只有一个详情页路由；导航高亮只命中一项。
5. **v2 新增路由用新前缀**：不迁移既有 URL（日记 / 项目作品 / 资料库链接保持有效；/study-room/works URL 不变，只改显示名）。

## 2. 站点地图与路由

### 2.1 站点地图

```
/
├── /study-room
│   ├── /study-room/life                生活记录（唯一一本摊开的书；v10 点击空书页或按 Enter/Space 写日记，无按钮）
│   ├── /study-room/life/:slug          日记详情（3D 书本 · 摊开双页）
│   ├── /study-room/resources           资料库（全部资料 / 资料 · 科目；四科筛选）
│   ├── /study-room/works               项目作品（全部项目作品；URL 不变）
│   └── /study-room/works/:slug        项目作品详情（3D 书本 · 摊开双页，URL 不变）
├── /community                          公共空间 · 帖子广场（最新 / 最热 / 公开内容 / 我的，4 tab + 真页码）
│   ├── /community/new                  发帖
│   └── /community/:postId              帖子详情（评论 / 点赞 / 收藏）
├── /tools                              工具窗格（6 卡 + 站长推荐快捷网页）
│   ├── /tools/pomodoro                 番茄钟
│   ├── /tools/stopwatch                正计时
│   ├── /tools/todo                     待办
│   ├── /tools/week-plan                周计划
│   ├── /tools/breathing                4-7-8 呼吸
│   └── /tools/countdown                考研倒计时卡（读 home.countdown.date）
├── /chat                               私信（单页双栏，?with= 直达、?conv= 打开会话；5 秒轮询）
├── /notifications                      通知中心
├── /me                                 我的 · 个人主页（登录）
│   └── /me/badges                      勋章墙
├── /u/:userId                          他人公开名片（登录后才可加好友/发消息/拉黑）
├── /settings                           设置（个人信息 / 账号安全 / 我的数据：导出 JSON + 注销账号 + localStorage 说明）
├── （无 /login /register 页面：v5 起登录 / 注册为全站弹窗 AuthDialog，两路径 404）
├── /admin                              管理后台首页（管理员 / 站长；管理员只读）
│   ├── /admin/users                    用户管理（站长可设角色 / 禁用 / 删除；管理员只读）
│   ├── /admin/content                  内容管理（阶段 9 起 5 tab：帖子 / 评论 / 日记 / 资料 / 作品 + 搜索 + 分页）
│   ├── /admin/announcements            公告管理（阶段 6：新增 / 编辑 / 启停 / 删除；requireAdminOrOwner）
│   └── /admin/site-config              站点配置（仅站长可编辑，白名单键 8 项；seed 另有 resources.subjects）
└── 404（error.vue 自定义）
```

### 2.2 路由表

| 逻辑名 | 路径 | 页面文件（R 阶段落地） | 页面 | 权限 | 阶段 |
| --- | --- | --- | --- | --- | --- |
| home | `/` | `pages/index.vue` | 首页（单屏：倒计时胶囊 + 品牌字标 + slogan + 双 CTA；v5 删第二屏「敬请期待」） | 公开 | R4 + v4 + v5 |
| tools | `/tools` | `pages/tools/index.vue` | 工具窗格（6 卡 +「站长推荐」快捷网页区） | 公开 | v4 + v5 + v6 |
| tools/pomodoro 等 6 页 | `/tools/pomodoro` `/tools/stopwatch` `/tools/todo` `/tools/week-plan` `/tools/breathing` `/tools/countdown` | `pages/tools/*.vue` | 各工具独立页（顶部「返回工具」） | 公开 | v5 |
| life | `ROUTES.life` = `/study-room/life` | `pages/study-room/life/index.vue` | 生活记录（唯一书，点空书页或 Enter/Space 写日记；v10 无按钮、无可见提示） | 公开（未登录显示空书 + 点书弹登录） | 既存 + v3 V2 + v4 + v5 + v6 |
| lifeDetail | `/study-room/life/:slug` | `pages/study-room/life/[slug].vue` | 日记详情 | 公开（草稿 / 私有 404） | 既存 + v3 V2 |
| resources | `/study-room/resources` | `pages/study-room/resources/index.vue` | 资料库（全部资料 / 资料 · 科目；四科筛选） | 公开（未登录显示登录引导） | 既存 + v3 V2 + v4 |
| works | `/study-room/works` | `pages/study-room/works/index.vue` | 项目作品（全部项目作品） | 公开（未登录显示登录引导） | 既存 + v3 V2 + v4 |
| workDetail | `/study-room/works/:slug` | `pages/study-room/works/[slug].vue` | 项目作品详情 | 公开（草稿 / 私有 404） | 既存 + v3 V2 |
| community | `/community` | `pages/community/index.vue` | 帖子广场 4 tab（最新 / 最热 / 公开内容 / 我的）+ 页码分页（`?tab=&page=`） | 公开（`mine` 需登录） | R6 + v4 + v6 |
| communityNew | `/community/new` | `pages/community/new.vue` | 发帖（去分区；标题 + 正文 + 正文附件） | 登录 | R6 + v6 |
| communityDetail | `/community/:postId` | `pages/community/[id].vue` | 帖子详情（正文附件 + 站长置顶按钮） | 公开 | R6 + v6 |
| chat | `/chat`（`?with=<userId>` 直达、`?conv=<id>` 打开会话） | `pages/chat/index.vue` | 私信（双栏单页 + 顶部昵称搜索加好友，v5） | 登录 | R7 + v5 |
| notifications | `/notifications` | `pages/notifications/index.vue` | 通知中心（阶段 7 起服务端 unreadCount 同步全局；进入 /notifications 后以列表结果同步头像区徽标） | 登录 | R7 + 阶段 7 |
| me | `/me` | `pages/me/index.vue` | 我的主页 | 登录 | R8 |
| myBadges | `/me/badges` | `pages/me/badges/index.vue` | 勋章墙 | 登录 | R8 |
| userProfile | `/u/:userId` | `pages/u/[userId].vue` | 公开名片 | 公开（仅白名单字段，无邮箱/密码） | R8 |
| settings | `/settings` | `pages/settings/index.vue` | 设置（个人信息 + 账号安全 + 阶段 10「我的数据」导出/注销） | 登录 | R8 + v3 V1/V4 + v6 + 阶段 10 |
| ~~timeCapsules~~ | `/time-capsules` | （已删，v5） | 404 | — | R8 → v5 下线 |
| ~~treeHoles~~ | `/tree-holes` | （已删，v5） | 404 | — | R8 → v5 下线 |
| ~~login / register~~ | `/login` `/register` | （已删，v5；全站弹窗 `AuthDialog`） | 404 | — | R5 → v5 弹窗 |
| admin | `/admin` | `pages/admin/index.vue` | 管理后台首页 | 管理员 / 站长 | R9 |
| adminUsers | `/admin/users` | `pages/admin/users/index.vue` | 用户管理 | 站长可写；管理员只读 | R9 |
| adminContent | `/admin/content` | `pages/admin/content/index.vue` | 内容管理（阶段 9 起 5 tab：帖子 / 评论 / 日记 / 资料 / 作品；`?type=&q=&page=&pageSize=` 分页 ≤50） | 管理员 / 站长可删 | R9 + v5 + 阶段 9 |
| adminAnnouncements | `/admin/announcements` | `pages/admin/announcements/index.vue` | 公告管理（新增 / 编辑 / 启停 / 删除） | 管理员 / 站长 | 阶段 6 |
| adminSiteConfig | `/admin/site-config` | `pages/admin/site-config/index.vue` | 站点配置 | 仅站长可写；管理员只读 | R9 |

**约定**

- `ROUTE_PREFIX = '/study-room'` 只约束生活记录 / 资料库 / 项目作品；v2 新页面一律顶层路径，不拼前缀。
- **三类内容个人空间（v3 V2 → v4 收口）**：三个列表页只展示「我的空间」（`?scope=mine`，含草稿 / 私有，可新建 / 编辑 / 删除 / 切换公开），未登录显示登录引导卡片；公开内容（`published=1 AND is_public=1`）不再由列表页展示，统一由公共空间「公开内容」tab 经 `GET /api/public-feed` 汇总展示（三表 UNION ALL 分页）。`/api/diaries|resources|works` 无 scope 仍为公开列表，写接口 `POST` / `PUT` / `DELETE` 归属校验在服务端。v4 删除 `ContentScopeTabs` 组件。
- **全站 replace（v3 V3）**：站内跳转一律 `replace`（`AppSmartLink` 透传 replace prop、`navigateTo(..., { replace: true })`、`router.replace`），不回退历史栈。
- **限流（v3 V3）**：`rate_limits` 表 + 中间件，超限 429 + `Retry-After`（注册 / 登录 / 发帖 / 会话 / 消息 / 改密 / 发码 / 验码）。
- **OG meta（v3 V1）**：`nuxt.config.ts` 输出 `og:title` / `og:description` / `og:type=website` / `og:url`（`og:image` 留注释）。
- **/friends 已下线（v3 V1）**：`pages/friends/index.vue` 已删，无 `/friends` 路由（404）；`ROUTES.friends` 常量与 `PRIMARY_NAV_KEYS` 中的 friends 已移除；/api/friends、/api/friend-requests、/api/blacklist 接口保留。好友 tab 常量 `FRIEND_TAB_*` 随之下线。
- 路由常量集中在 `constants/routes.ts`（R3/R5 落地）；页面路径由常量派生，页面内不写死字符串。
- 公开内容筛选：资料库 `subject` 白名单四科 `politics` / `english` / `math` / `major`（客户端状态切换，不写 URL）；公共空间 tab 写 `?tab=`（v6：`tab=latest|hot|public|mine`，默认 `latest`；`public` 走 `/api/public-feed` 且不分页返回空页；`mine` 需登录；`latest` / `hot` 走 `/api/posts?tab=&sort=&page=&pageSize=`、`sort` 默认由 tab 推导）；页码写 `?page=N`（v6，真分页，无「加载更多」）。
- 登录弹窗（v5）：受限页未登录 → `middleware/auth.ts` 调 `openAuthDialog('login', to.fullPath)`，留在当前页并弹 `AuthDialog`；登录 / 注册成功后回 `redirect`（`safeRedirectPath` 仅允许站内路径），必要时刷新当前页数据。`/login`、`/register` 404；`middleware/guest.ts` 已删。
- 公开/受限：`/u/:userId` 公开可读；`/me`、`/settings`、`/me/badges`、`/chat`、`/notifications`、`/community/new`、`/admin*` 要求登录（`AUTH_REQUIRED_PATTERNS` + `/admin` 由 auth 中间件判角色 403；未登录弹 AuthDialog 留在本页）。
- 公告卡（阶段 6）：`layouts/default.vue` 用 `useFetch('/api/announcements')` 取数，仅在 `/` 与 `/community` 渲染 `AnnouncementBar`；seed 的公告全部 `active = 0`，后台启用后即显示；无公告时外层与组件 `v-if` 均不渲染。

### 2.3 导航

**顶部导航（居中胶囊，7 项主导航）**：首页 · 生活记录 · 资料库 · 项目作品 · 公共空间 · 聊天 · 工具；右侧仅 `AppUserMenu` + `AppMobileNav`（v6 去「更多」下拉整块、全屏按钮、浅薄荷主题切换）。主导航 `xl`（1280）起显示，1024 用移动端菜单；`AppMobileNav` 面板 `xl:hidden` 且无「更多」分组标题。

| key | 标签 | 路径 | 高亮规则 |
| --- | --- | --- | --- |
| `home` | 首页 | `/` | `path === '/'` |
| `life` | 生活记录 | `/study-room/life` | `path === life || startsWith(life + '/')` |
| `resources` | 资料库 | `/study-room/resources` | `path === resources` |
| `works` | 项目作品 | `/study-room/works` | `path === works || startsWith(works + '/')` |
| `community` | 公共空间 | `/community` | `path === community || startsWith(community + '/')` |
| `chat` | 聊天 | `/chat` | `path === chat || startsWith('/chat/')` |
| `tools` | 工具 | `/tools` | `path === tools || startsWith('/tools/')` |

- **登录态**：未登录显示「登录」胶囊按钮（点击 `openAuthDialog('login')` 弹窗）；已登录显示头像胶囊 + 用户名，点击展开菜单（`constants/nav.ts` `userMenuItems(isAdmin)`：通知 / 我的 / 设置 / 管理后台（仅 owner|admin）/ 退出登录），无「更多」项。
- 移动端（<xl）：主导航收进抽屉/下拉；页头保留 Logo 与头像。抽屉在 Esc 关闭并把焦点还给触发按钮。
- 导航数据来源：`site_config` 的 `nav.items` 只保存 key/label（`home|life|resources|works|community|chat|tools`），href 由 `ROUTES[key]` 派生；未知 key 跳过；缺配置用代码默认 7 项。
- **页头与导航不出现任何预留槽位按钮**，7 项主导航 + 登录/头像菜单之外无其他入口（v6，D-044；取代 D-025 的「更多」下拉）。

### 2.4 高亮与角标

- 高亮只命中一项，用 `aria-current="page"`。
- 聊天/通知/好友申请未读数量用 `aria-label` 附加数字（如「聊天，3 条未读」），角标颜色用 `accent`/珊瑚色 token，数字不单独承载语义。
- **头部通知未读徽标（阶段 7）**：已登录才渲染通知铃铛（`AppSmartLink :to=ROUTES.notifications`，`BaseIcon bell`）；未读数 >0 时显示 `bg-danger` 徽标（>99 显示「99+」，数字 `aria-hidden`，`aria-label` 如「通知，未读 3 条」）；未登录不请求 `unread-count`，无未读时不显示红点。
- **公域/私域 robots（阶段 3）**：`isPrivateRobotsPath(path)` 判定 `/admin` `/settings` `/me` `/chat` `/notifications` `/tools` → `layouts/default.vue` 的 `useSeoMeta robots` 输出 `noindex, nofollow`；其余 `index, follow`；`nuxt.config.ts` 静态兜底保持 `index, follow`。
- **canonical 白名单（阶段 5）**：`constants/routes.ts` `CANONICAL_QUERY_KEYS = ['page','sort','tag','kind','q']` + `canonicalPathWithQuery(fullPath)`（忽略 hash、去尾斜杠、只留白名单键、参数顺序固定、空值丢弃）。
- **公开内容流查询（阶段 10）**：`/api/public-feed?kind=diary|resource|work&q=…&page=&pageSize=`；`kind` 非法 400；`q` ≤60 字、`LIKE ? ESCAPE '\'` 转义；`/api/posts` 的 `tab` 仅接受 `latest|hot|mine`（`tab=public` 400），关键词过滤不在 `/api/posts` 提供（搜索用 `/api/public-feed` 或后台内容搜索）。
- `role="status"` 用于操作反馈（如 toast）；v4 起在线人数胶囊已随首页装饰一并移除。

## 3. 数据 → 页面映射

| 页面 | 读取表 / 查询 | 读/写 | 过滤条件 |
| --- | --- | --- | --- |
| `/` | site_config（slogans / countdown.date / site.title） | 只读 | v4 起不再读 diaries / announcements / online 计数 |
| 生活记录 · 我的空间 | diaries | 登录后写（本人内容） | `scope=mine` 仅本人全部（含草稿 / 私有）；未登录不请求，渲染空书（点书弹登录）；v5 去掉 checkins / checkin_items |
| 日记详情 | diaries、works(书本彩蛋) | 作者可写（PUT / DELETE） | 公开 `published=1 AND is_public=1 AND slug=?`；作者可读自己草稿 / 私有；他人草稿 / 私有 404 |
| 资料库 | resources | 登录后写（本人内容） | `scope=mine` 仅本人；科目筛选 `subject` 白名单四类 politics/english/math/major（客户端切换） |
| 项目作品 | works | 登录后写（本人内容） | `scope=mine` 仅本人；详情同上 |
| 公共空间 | posts、post_likes、post_favorites、comments；公开内容 tab 走 `queries/publicFeed.ts`（diaries / resources / works 三表） | 登录后写 | 帖子 `status='visible'`；`?tab=recommend|latest|public|following|mine|sameSchool`（后三需登录）；`public` 调 `GET /api/public-feed`（`published=1 AND is_public=1` 三表 UNION ALL 分页） |
| 帖子详情 | posts、comments、post_likes、post_favorites | 登录后写 | `posts.status='visible'`，评论 `visible` |
| 发帖 | posts、attachments | 写 | 登录，标题 1–80，正文 1–5000（v6 去分区，`tags` 固定 `[]`），正文附件经 `POST /api/attachments`（kind=`post`，≤5MB）以标记行追加到正文末尾 |
| 私信 / 聊天 | conversations、conversation_members、messages、users、users.search | 写 | 登录且为会话成员；任意同学可发起（v3 V3）；被拉黑（任一方）建会话 / 发消息 403「你们之间存在拉黑关系」；v5 加昵称搜索 `GET /api/users/search?q=`（公开字段 id/nickname/avatar_url/signature + relation，排除自己与双向黑名单，最多 10 条，限流 30/min/uid） |
| 通知 | notifications | 写（已读） | 登录，`user_id=me` |
| 我的 / 个人主页 | users、posts、friendships(好友数)、user_badges(勋章数) | 读 | 本人 / 他人均走公开投影（`getPublicProfile`），他人无邮箱/密码；v5 去掉打卡天数 |
| 设置 | users、banned_users、human_checks（v7 人机验证）、sessions、rate_limits、attachments（v6） | 写（POST /api/me/profile、/api/me/password、/api/me/email、/api/blacklist/:id/remove、POST /api/attachments；GET /api/captcha 人机验证） | 仅本人；个人信息（含 8 个预设头像 + 从电脑上传头像）+ 账号安全（修改密码吊销全部会话 / 更换邮箱人机验证图形验证码 / 黑名单列表 + 解除拉黑） |
| ~~时光胶囊 / 情绪树洞~~ | time_capsules / tree_holes | 下线（v5） | 表保留不删、无迁移；页面 / API / 组件 / 菜单入口全删，seed 无样例 |
| 管理后台 | users、posts、comments、site_config | 写（权限差） | `requireAdminOrOwner` / `requireOwner`；管理员只读用户与站点配置，仅站长可写；内容管理 v5 仅 帖子 / 评论 两 tab |
| 登录 / 注册（弹窗） | users、sessions、rate_limits、friendships | 写 | 公开（`AuthDialog`）；限流 register 5/h/IP、login 10/15min/IP + 账号；注册成功自动与站长（id=1）建好友 `INSERT OR IGNORE friendships(1,newId)`；seed 站长 Zelm |
| 工具 `/tools` 及 6 子页 | 无（全部 localStorage，键 `dsh_tools:{userId|guest}:{tool}`，统一 `composables/useToolStore.ts`） | 纯前端 | 公开；登录用户与游客数据隔离；倒计时默认读 `site_config['home.countdown.date']` |

## 4. 页面区块规格

### 4.1 首页 `/`（v6 单屏）

1. **页头**：居中悬浮半透明胶囊导航（Logo 字标 + 7 项导航 + 登录/头像）。
2. **唯一一屏（`.home-deck`，v4 收紧、v5 删 `.home-track` / `.home-panel`）**：`HomeHero` —— 倒计时胶囊（clock 图标 +「距考研 N 天」，东八区，来自 `home.countdown.date`，v4 默认 `2027-12-18`）+ 字标 `HomeWordmark`（固定品牌名 **Zelm Postgraduate Room**，纯文字）+ 定位副标题「考研交友学习社区 | 陪伴 · 分享 · 一起上岸」+ 随机 slogan（D-020 8 条候选、SSR 首屏稳定、reduce 关过渡）+ 双 CTA（v6）：主按钮已登录 → `/study-room/life`，未登录 → `openAuthDialog('login', ROUTES.life)`；次按钮「逛逛公共空间」→ `/community`。
3. **已删（v5）**：第二屏「敬请期待」`HomeComingSoon`（组件已删）、`screen/go` 状态机、圆点 /「下一屏」按钮、键盘 ←/→ 与触摸切换。首页只渲 Hero 一屏。
4. **布局**：`layouts/default.vue` 对 `route.path === '/'` 收紧 main 内边距（`flex flex-col justify-center py-2 lg:py-3`）；五档视口（375×667 / 768×1024 / 1024×768 / 1280×800 / 1440×900）实测首页 `scrollHeight === innerHeight` 零纵向滚动。
5. **已移除（v4）**：公告卡 `AnnouncementBar`、功能图标行 `HomeFeatureStrip`、在线人数胶囊 `HomeOnlinePill`、🔥/⚡/✨/💖 emoji、最新日记区块 `LatestDiaries` 与 `onlineCount`；v5 再删 `HomeComingSoon`（组件文件已删）。
6. **页脚**：`AppFooter` 极简一行 `© {year} {site.title}`（无 `footer.note`、无大留白）。

> 补：首页不挂 BookViewer；Hero 主标题恒稳定，仅副标题随 slogan 变化。

### 4.2 公共空间 `/community`

| 区块 | 内容 |
| --- | --- |
| 公告卡 | 阶段 6 起启用：布局 `useFetch('/api/announcements')` 进 SSR payload，仅 `/` 与 `/community` 渲染 `AnnouncementBar`（无启用公告时整体不渲染）；seed 的 announcements 仍全部 active=0，后台 `/admin/announcements` 可管理 |
| 页头 | h1 公共空间 + 说明 +「发帖」主按钮（未登录 → 弹 AuthDialog，redirect=/community/new） |
| Tab | v6：最新 / 最热 / 公开内容 / 我的（`?tab=latest|hot|public|mine`，默认 latest；`POST_TAB_KEYS`，`PostTabBar` role=tablist）；`mine` 未登录走登录引导（不经 `/api/posts?tab=mine` 401）；`public` 走 `GET /api/public-feed` |
| 排序 | 列表 tab 自带排序语义（`latest` = `pinned DESC, created_at DESC, id DESC`；`hot` = `pinned DESC, like_count+comment_count DESC, created_at DESC, id DESC`）；接口接受 `sort=latest|hot`（缺省按 tab 推导） |
| 帖子流 | 帖子 tab：PostCard（v6 置顶徽标「置顶」+ 作者 + 时间 + 标题 h3 + 摘要 + 标签 + 点赞 / 评论 / 收藏数）；公开内容 tab：按 kind 渲染 `DiaryCard` / `WorkCard` / `ResourceList` |
| 状态 | 空态 C-1（「还没有帖子」；`mine` 专属「你还没有发过帖子」；公开内容 tab 专属「同学们把日记、资料或项目作品设为公开后会出现在这里。」）；骨架 SkeletonPostList；错误 E-1；单列列表无右侧栏 |
| 分页 | v6 真页码：`?page=N`（1-based），`pageSize=10`；`nav aria-label="分页"` 上一页 / 页码按钮（`aria-label="第 N 页"`、`aria-current="page"`）/ 下一页 +「第 X / Y 页 · 共 N 条」；`totalPages` 变化时 `pageNumbers` 显示（≤7 全出，否则 1…cur±1…last 带 gap）；无「加载更多」 |

### 4.3 帖子详情 `/community/:postId`

- 面包屑「← 返回公共空间」；h1 帖子标题（v6 置顶时标题旁「置顶」徽标）；作者行（头像、昵称、加好友按钮）；正文（BaseProse，v6 经 `parseContentAttachments` 剥离附件标记行）；v6 附件区 `ContentAttachments`（图片缩略图 / 其他格式下载链接）；标签；点赞 / 收藏 / 分享（复制链接）按钮；v6 仅站长可见「置顶 / 取消置顶」按钮（`POST /api/posts/:id/pin`，shield 图标）。
- 评论区：h2「评论 · N」；评论列表（h3 作者 + 时间 + 正文 + 删除自己的）；评论输入框（登录可用；未登录提示去登录）；空态 C-2「还没有评论」。
- 作者卡片：头像、昵称、简介、加好友 / 发私信（任意同学均可发，v3 V3 放开）。
- 下架/删除的帖子 → 404 + D-3「帖子已删除或不可见」。

### 4.4 发帖 `/community/new`

- 表单（v6）：标题（必填 1–80）、正文（1–5000，纯文本；有附件时正文可空）、正文附件 `AttachmentDropzone`（kind=`post`，≤5MB，图片缩略图 / 其他下载链接）；去分区（无单选），提交 `tags: []`；附件以 `![name](url)` / `[name](url)` 标记行追加到正文末尾。
- 提交后跳转新帖详情；失败保留输入并展示错误；取消回列表。
- 校验规则在服务端同样执行（不信任前端）。

### 4.5 好友页已下线（v3 V1）

- `/friends` 页面（原 R7 三 tab + R8 第四 tab：我的好友 / 收到的申请 / 好友推荐 / 黑名单）已删除；访问 `/friends` 返回 404。
- 保留：`/api/friends`、`/api/friend-requests`、`/api/blacklist` 接口与 `queries/friends.ts`；他人名片页的「加好友」按钮保留；黑名单管理搬入设置页（见 §4.9）。
- 空态 F-1 / F-2 不再有页面引用（常量保留在 `constants/states.ts`）。

### 4.6 私信聊天 `/chat`（单页，R7 落地）

- 双栏（桌面 lg 三列：左 1 会话列表 + 右 2 聊天窗）：左侧顶部昵称搜索框 `#chat-user-search`（v5，300ms 防抖 → `GET /api/users/search?q=`，结果项显示「已是好友 / 已申请 / 加好友」按钮，加好友走 `POST /api/friend-requests`）；其下 ConversationItem（头像 / 昵称 / 摘要 / 时间 / 未读角标 `aria-label 未读 N 条`）；右侧聊天窗（MessageBubble 消息流 + ChatComposer 输入框）。
- 直达：`?with=<userId>`（已有会话直接打开，否则 `POST /api/conversations {peerUserId}` 建会话后打开）；`?conv=<id>` 打开指定会话；打开会话时 GET messages?after=0 并置本地未读 0。
- 轮询：打开会话后每 5s 拉增量（`after=<lastMessageId>`），`document.hidden` 跳过、防重入、切会话/离开页面/onUnmounted 清理（页面卸载后无残留 interval）。
- 发送：POST messages 成功后追加并清空输入；不做乐观追加。
- 移动端：选中会话后显示返回按钮回列表（单栏切换）。
- 空态：M-1 还没有会话 / M-2 会话无消息「打个招呼吧」；被拉黑 403 提示写在页内 `role=alert`（列表仍可用）。页内说明「可以给任意同学发私信；若对方将你拉黑，将无法继续发送。」
- 任意同学可发起会话（v3 V3，不再要求好友）；被拉黑（任一方）建会话 / 发消息 403「你们之间存在拉黑关系」；限流：建会话与发消息 30/min/uid + 20/min/IP；站内跳转 replace。

### 4.7 通知中心 `/notifications`

- 筛选：全部 / 好友申请 / 回复 / 点赞收藏 / 系统（公告）。
- 每条：图标 + 文案 + 时间 + 未读点；点击跳转对应资源并标记已读；「全部已读」按钮。
- 空态：N-1 暂无通知；骨架；错误 E-1。
- **未读计数（阶段 7）**：`GET /api/notifications/unread-count`（requireUser，`{ data: { unreadCount } }`）；`POST /api/notifications/read-all` 与 `POST /api/notifications/:id/read` 返回更新后的 `unreadCount`；`composables/useNotificationUnread.ts` 客户端 5s 轮询（`document.hidden` 暂停、`onUnmounted` 清理、登录态变化启停），`components/AppHeader.vue` 在通知铃铛显示红点/数字（>0 显示，>99 显示「99+」，`aria-label` 带未读数，未登录不请求）；纯函数在 `utils/notifications.ts`。

### 4.8 我的 / 个人主页 `/me` 与 `/u/:userId`（R8 落地）

- 头部 ProfileHeader：头像（BaseAvatar lg）、kicker（我的主页 / 同学名片）、昵称（h1）、签名「…」、目标院校 · 专业、简介。
- 统计条 StatsGrid（v5）：发布帖子 N 条、好友 N 位、勋章 N 枚（删「坚持打卡 N 天」）。
- `/me`（登录）：ProfileHeader actions = 编辑资料 / 查看公开名片；三张入口卡（我的动态、勋章墙、编辑资料；v3 V1 移除「好友」入口）。
- `/u/:userId`（公开读名片，游客可见）：本人 → 编辑资料 / 我的主页；他人且已登录 → 加好友（POST /api/friend-requests）、发消息（→ /chat?with=）、拉黑（填原因 + 确认拉黑 → POST /api/blacklist）；未登录 → 加好友/发消息弹 AuthDialog 并保留 redirect；名不存在 404（EmptyState「找不到这位同学」）。
- 公开名片只返回白名单字段（id、昵称、头像、简介、签名、目标院校/专业、注册时间、统计），绝不含邮箱 / 密码 / 会话。

### 4.9 设置 `/settings`（R8 落地 + v3 V1 黑名单 + v3 V4 改密 / 改邮箱 / 预设头像）

- **个人信息（v9）**：头像改 `AvatarPicker` 八宫格单选（`/images/avatars/avatar-1..8.svg`，role=radiogroup + aria-checked），删头像 URL 输入框与「更新你的公开资料…」「头像会优先显示上面的链接…」旧文案；昵称、个性签名、个人简介、目标院校、目标专业；只读邮箱；保存发 `POST /api/me/profile`（`avatar_url` 限八预设白名单，非法 422）。v9 另增「隐私设置」卡：个人资料 / 生活记录 / 资料库 / 项目作品四项开关（role=switch，勾选即 `POST /api/me/privacy` 即时保存）。
- 保存按钮（主）+ 还原（dirty 时可点）+ 成功反馈 `role="status"`（「资料已保存」）；本地校验与服务端一致（昵称 1–20、签名 ≤ 60、简介 ≤ 200、院校/专业 ≤ 40、头像 URL 须 http(s) 或站内路径）；提交 `POST /api/me/profile`，成功后 `useAuthUser` 用户态就地更新。
- **账号安全（section aria-labelledby="settings-security-heading"）**：
  - **修改密码（v3 V4）**：当前密码（#settings-pwd-current）/ 新密码（#settings-pwd-next）/ 确认新密码（#settings-pwd-confirm）+ 显示 / 隐藏切换；提交 `POST /api/me/password`；旧密码错 422「当前密码不正确」、弱密码 422「密码至少 8 位，且同时包含字母与数字」、新旧相同 422、两次不一致前端提示；成功后吊销全部会话、清本地用户态并弹 `AuthDialog` 登录态（提示条「密码已修改，请重新登录」，v5 不再跳 `/login`）。
  - **更换邮箱（v7 / D-045，人机验证）**：新邮箱（#settings-email-new）+ 人机验证区——图形验证码图片（`GET /api/captcha` 取 `{ id, image, expiresInSeconds }`，132×44 SVG，点击图片或按钮刷新，`aria-label="换一张验证码图片"`，`alt="人机验证图片，点击可更换"`）+ 4 位输入框（#settings-email-captcha，maxlength 4，`autocomplete="off"`，不区分大小写，输入展示大写）；文案「无需邮箱验证码，完成下方人机验证即可更换。」「4 位字母或数字，不区分大小写；10 分钟内有效，最多尝试 5 次。看不清可点击图片换一张。」；提交 `POST /api/me/email` body `{ new_email, captcha_id, captcha_code }`，成功后提示「邮箱已更新」并就地更新用户态与只读邮箱（不轮换会话）并刷新验证码；失败显示服务端 message（如「人机验证不正确」「人机验证已失效，请刷新后重试」「尝试次数过多，请刷新后重试」「该邮箱已被占用」）并自动换一张（一次性消费）。页面挂载时预取一张验证码。已无「发送验证码」按钮、倒计时与邮件 503 提示。
  - **黑名单（v3 V1）**：h3「黑名单」；列表复用 `BlacklistItem`（头像 / 昵称 / 院校专业 / 拉黑原因 / 拉黑时间 / 解除拉黑二次确认），数据 `GET /api/blacklist`，解除 `POST /api/blacklist/:id/remove`；空态「黑名单还是空的。拉黑后，对方将无法向你发好友申请或私信。」；添加拉黑仍只在他人名片页（`/u/:userId`）。
- **我的数据（阶段 10，`aria-labelledby="settings-data-heading"`）**：
  - 「导出我的数据」→ `GET /api/me/export`（requireUser，`Content-Disposition: attachment`，JSON 含 profile / diaries / resources / works / posts / comments / tool_shortcuts / notifications；不含 sessions / token_hash / password_hash / 邮箱 / 其他用户数据；空集合返回 `[]`）。
  - 「注销账号」二次确认（`role="alertdialog"`，输入「注销」才可提交）→ `POST /api/me/delete`（requireUser；`users.status='deleted'`、吊销全部 sessions、`cleanupContentAttachments` 清理其日记/资料/作品/帖子/评论附件、`clearSessionCookie`；限流 `me:delete` 10 分钟 3 次；成功跳首页）。
  - 说明块：工具偏好与草稿仅保存在本机浏览器 `localStorage`，不上传服务器。
- 未做：消息设置开关、外观主题切换。

### 4.10 时光胶囊 / 情绪树洞（v5 下线，D-043）

- 页面 `pages/time-capsules/`、`pages/tree-holes/`、组件 `CapsuleCard` / `TreeHoleCard`、查询 `queries/capsules.ts` / `queries/treeHoles.ts`、接口 `server/api/time-capsules/**` / `server/api/tree-holes/**` 全部删除；`/time-capsules`、`/tree-holes` 返回 404；导航「更多」与常量 `ROUTES`、`ROUTE_AUTH_META`、`MoreMenuItem.icon`、`constants/profile.ts` 对应项删除；后台内容管理不再有「树洞」「胶囊」tab。
- 数据库表 `time_capsules`、`tree_holes` 保留不删、不加迁移；seed 不再写入示例数据（DELETE 语句保留）。
- 空态码 TC-1 / TH-1 从 `constants/states.ts` 移除。

### 4.12 勋章墙 `/me/badges`（R8 落地）

- 页头 h1 勋章墙 + 副标「每一枚勋章，都是考研路上留下的印记。」+ 已获得/总数 pill；9 枚勋章全部列出（grid sm:2 lg:3）。
- BadgeCard：已获得（accent 边 + accent-soft 底高亮 +「已获得」+ 获得时间）vs 未获得（灰显 grayscale + 锁定 + 获得条件）。条件文案按 badges.condition_type（manual / post_count / like_received）由 condition_value 生成；v5 删 `checkin_streak` 文案分支（历史数据行保留）。
- 数据源：GET /api/me/badges（badges LEFT JOIN user_badges）。不做自动发放 / 后台发放。
- 空态：B-1 还没有勋章，多参与公共空间与内容分享，勋章会出现在这里。去生活记录。

### 4.13 登录 / 注册弹窗 `AuthDialog`（v5，D-043）

- `components/AuthDialog.vue` 挂载于 `layouts/default.vue`（`<Teleport to="body">`，`role="dialog"` `aria-modal="true"` `aria-labelledby="auth-dialog-title"`；v6 遮罩层 `items-center` 垂直居中），状态在 `composables/useAuthDialog.ts` 的 `useState('auth-dialog')`：`{ open, mode: 'login' | 'register', redirect, notice }`。
- `openAuthDialog(mode = 'login', redirect = '', notice = '')`：全站唯一入口；`closeAuthDialog()`、`switchAuthDialogMode(mode)`。
- 弹窗内含「登录 / 注册」切换 tab（`role="tablist"` + `aria-selected`）；表单字段 `#auth-nickname` / `#auth-email` / `#auth-password`；登录校验邮箱格式 + 密码非空，注册校验昵称 1–20、密码 ≥ 8 且含字母数字；调用 `useAuth().login / register`（`POST /api/auth/login`、`POST /api/auth/register` 不变）。
- 成功后：`safeRedirectPath(state.redirect, '')` 若与当前路径不同则 `navigateTo(target, { replace: true })`；否则在受保护路径上 `window.location.reload()` 刷新数据。
- Esc 关闭、遮罩点击（仅点在遮罩本身且非提交中）关闭、Tab 焦点循环、打开时记录上次焦点并聚焦首个输入、关闭归还焦点；错误在弹窗内 `role="alert"` 提示；`notice` 字段用于「密码已修改，请重新登录」等提示条。
- v9：`AuthDialog` 本体 `max-h-[calc(100vh-4rem)] overflow-y-auto`；注册态挂 `AvatarPicker`（默认 `avatar-1.svg`），`register` 提交含 `avatar_url`（白名单校验）。
- `pages/login.vue`、`pages/register.vue`、`middleware/guest.ts`、`constants/routes.ts` 的 `AUTH_ROUTES` / `GUEST_ONLY_PATTERNS` / `isGuestOnlyPath` / `loginRedirectPath` 全部删除；`/login`、`/register` 404。
- 触发点：`AppUserMenu` 未登录「登录」按钮、`HomeHero`「立即体验」、`middleware/auth.ts` 未登录访问受限页（`openAuthDialog('login', to.fullPath)` 后留在当前页）、各列表页 / 公共空间 / 他人名片 / 设置页的 `openAuthDialog(...)` 按钮；改密成功 → `openAuthDialog('login', '', '密码已修改，请重新登录')`。

### 4.14 管理后台 `/admin`（R9 落地，权限差）

- 布局：顶部后台导航（概览 / 用户 / 内容 / 站点配置）+ 返回前台；非管理员（普通用户）访问 → 403（`middleware/auth.ts` `abortNavigation(createError 403)`），渲染 Nuxt 错误页 E-2「页面暂时打不开」。
- `/admin` 概览：统计（用户数 / 帖数 / 评论等）+ 入口卡。
- `/admin/users`：用户列表（id、昵称、邮箱、角色、状态、注册时间、最后登录、发帖数，分页 10）；站长可设/撤管理员（不能动站长本人，`assertNotOwner`）、禁用/启用、删除（软删）；管理员只读（`AdminUserRow` 无操作按钮且提示只读）。
- `/admin/content`（v5；阶段 9 扩为 5 tab）：帖子（软删 `status=deleted`）、评论（物理删并回写评论计数）、日记 / 资料 / 作品（物理删，经 `cleanupContentAttachments` 清理正文与封面附件）；关键词搜索 `q`（≤60 字，`LIKE ? ESCAPE '\'` 转义 `% _ \`）+ 真页码分页（pageSize 默认 10、≤50）；查询层 `normalizeAdminContentPage` / `listAdminContentPage` / `deleteAdminContent` 在 `queries/admin.ts`。
- `/admin/site-config`：站点配置表单（v4 收敛后白名单键 8 项：site.title / site.slogan / site.description / home.hero.subtitle / home.hero.note / home.hero.slogans / home.countdown.date / nav.items；seed 另有 resources.subjects 四科清单，只读不在此表单编辑；已删 `home.hero.title` / `footer.note` / `online.fallback` / `community.recommend.rule`）；仅站长可编辑，管理员只读且显示「站点配置仅站长可编辑」。
- 权限：`requireOwner` / `requireAdminOrOwner` / `assertNotOwner`；不做举报、数据看板、勋章发放。
- **公告管理（阶段 6）**：`/admin/announcements` 页面 + `pages/admin/index.vue` 入口卡；API `GET /api/admin/announcements`（列表含 active/pinned）、`POST /api/admin/announcements`（新增）、`POST /api/admin/announcements/:id/update`、`.../delete`（硬删）、`.../toggle`（启停），全部 `requireAdminOrOwner`；标题 1–80、正文 1–1000；公开接口 `GET /api/announcements` 只返回 `active=1`（最多 20 条，pinned 优先）。
- `/admin/announcements`（阶段 6）：站长 + 管理员可用；公告新增 / 编辑 / 启停 / 删除，接口 `GET|POST /api/admin/announcements`、`POST /api/admin/announcements/:id/{update,delete,toggle}`（已登记 write-route-registry，限流规则 `admin-announcements:write` 10 分钟 60 次）。

### 4.15 404 / 错误页

- `error.vue`：404 → sr-only h1「找不到这个页面」+ EmptyState missing「这个地址没有对应内容，可能链接有误。」「回到首页」；非 404 → ErrorState E-2「页面暂时打不开」。
- 403（无权限）：由 auth 中间件 `abortNavigation(createError 403, '需要管理员权限')` 触发错误页（E-2 呈现），无 E-3 专属页。

### 4.16 既有内容站页面（保留，R3 仅换皮）

- 生活记录、资料库、项目作品列表/详情区块与状态（见历史 IA v1.1 §4.2–§4.6）；R3 只替换 token / 布局壳。
- **v4 列表页收口**：三个列表页只保留「我的空间」（`?scope=mine`，`immediate: loggedIn`），未登录渲染登录引导（资料库 / 项目作品为引导卡片 + 去登录按钮（弹 AuthDialog）；生活记录直接渲染空书 `BookViewer` → 点击空书页弹 AuthDialog，登录成功后自动打开创建弹窗；已登录直接开）；标题为「全部资料 / 资料 · X」「全部项目作品」（v10 去「我的空间 · 」前缀）；`ContentScopeTabs` 组件已删。v5 删 `DiaryListView` 与 `CheckinBoard` / `CheckinOverview` / `CheckinDuration` / `SkeletonCheckinBoard`。
- **生活记录页直接是书（v5 / v6）**：`/study-room/life` 直接渲染唯一 `BookViewer`（kind=diary；v10 页面无任何新建按钮与可见提示，`create-label` 仅保留 prop）；点击空书页（非链接 / 按钮 / 输入）或聚焦书页按 Enter/Space 触发 `create` → `ContentEditorDialog`；跳转表单示例日期 placeholder 为 2027-01-01；保留作者操作（编辑 / 切换公开 / 删除）与日期跳转；详情页 `/study-room/life/:slug` 正文经 `parseContentAttachments` 渲染 body + `ContentAttachments`。
- **正文附件（v6，D-044）**：日记 / 资源 / 作品 / 帖子编辑器均含 `AttachmentDropzone`（拖放或选择文件；≤5MB；15 种格式；图片 >400KB 自动压缩；上传进度）；资源库附件上传成功自动填入 `url` 字段；日记 / 作品 / 帖子以标记行追加到正文末尾；展示端 `ContentAttachments` 图片缩略图（`max-h-64`）、其他格式下载链接。
- **书本摊开双页（v4）**：生活记录 / 项目作品详情保留 BookViewer（kind=diary/work，三重条件 + SSR fallback `.book-fallback`）。桌面默认摊开双页：每屏 2 页（`leftIndex = 2 * spread`、`rightIndex = leftIndex + 1`、`spreadCount = ceil(count / 2)`），`.book-spread` 内含 `.book-spine` + `.book-leaf--left` / `.book-leaf--right`（空位 `.book-blank`）；控制条「上一页 / 第 X / N 页 · 当前标题 / 下一页」+ 页码点；键盘 ←→ / Home / End。`BookPage` 正文整体包 `<NuxtLink replace>` 进详情；作者（`owner`）在每页顶部看到 `.book-page-action` 按钮（编辑 / 设为私有|公开 / 删除），事件抛给详情页并 refresh；详情页不再有顶部独立作者操作块。

- **v10 界面规则（D-048）**：`pages/study-room/resources/index.vue` 标题「全部资料」或「资料 · 科目」、`works/index.vue` 标题「全部项目作品」（去「我的空间 · 」前缀）；生活记录页删除「写第一篇」「登录后写日记」按钮，点击空书页 → `emit('create')`，`section.book-root`（role=group tabindex=0）支持 Enter/Space，未登录点击弹 AuthDialog 登录成功后自动打开创建弹窗；`BookViewer` 跳转输入 placeholder 示例日期 `2027-01-01`，空态只显示「还没有日记」；`EmptyState` description 为空不渲染 `<p>`；资源/作品/聊天空态与 `states.ts` M-1/M-2 引导副文案清空；设置页去可见大标题只留 `<h1 class="sr-only">设置</h1>`；回退规范 `isPrimaryNavPath(path)`——7 个主导航互跳 replace（history.length 不增长），其余 push（+1）；日记表单「心情」改「天气」(`WeatherCode` 五档：sunny ☀️ / cloudy ⛅ / overcast ☁️ / rain 🌧️ / windy 💨)。

### 4.17 工具 `/tools`（v4 新增，v5 拆页）

- `/tools`：v6 顶部新增「站长推荐」快捷网页区（section aria-labelledby="tool-shortcuts-heading"）：`GET /api/tool-shortcuts` 返回 `{ data: { items: [{ id, title, url, sort_order, created_by, created_at }] } }`，按 `sort_order ASC, id ASC`；每条为外链 `<a target="_blank" rel="noopener noreferrer">`（title + external 图标）；非 owner 无条目时显示「站长还没有添加推荐网页。」；仅 owner 可见新增 / 编辑 / 删除（`POST /api/tool-shortcuts` body `{ title, url, sort_order }`、`PUT /api/tool-shortcuts/:id`、`DELETE /api/tool-shortcuts/:id`；服务端校验 标题 1–30、链接 `https?://` ≤500、sort_order 0–9999，403 非站长；限流 `tool-shortcuts:write` 60/10min）。其下 6 个工具卡窗格（网格展示，仅标题 + 一句说明 + 图标，链接到各自独立页）；每页顶部有「返回工具」`NuxtLink to="/tools"`。
- 6 个独立页：
  1. `/tools/pomodoro` 番茄钟：多任务，25 分钟工作段，添加 / 开始暂停 / 重置 / 删除，页面内提示（不调 Notification API）。
  2. `/tools/stopwatch` 正计时：多个秒表（开始 / 暂停 / 清零 / 删除）。
  3. `/tools/todo` 待办：增 / 删 / 勾选。
  4. `/tools/week-plan` 周计划：周一至周日 7 天 + 本周新增项。
  5. `/tools/breathing` 4-7-8 呼吸：吸 4 秒 / 屏 7 秒 / 呼 8 秒，循环计数。
  6. `/tools/countdown` 考研倒计时卡：读 `site_config['home.countdown.date']`（当前 `2027-12-18`），按东八区计算剩余天数。
- 存储：全部 `localStorage`，键前缀 `dsh_tools:{userId | 'guest'}:{tool}`（登录用户与游客隔离）；统一封装 `composables/useToolStore.ts`（`useToolPrefix`、`useToolStore(key, fallback)` → `{ state, hydrated }`：`onMounted` 读、deep watch 写回；`toolUid()`、`fmtClock(seconds)`、`WEEK_DAYS`）；无后端接口、无新依赖。

## 5. 状态与文案

### 5.1 空态（Empty State）

| 码 | 场景 | 标题 / 文案（主） | 操作 |
| --- | --- | --- | --- |
| H-1 | 首页最新日记为空（v4 起首页不再展示该区块，常量保留） | 还没有日记 / 等第一篇记录出现 | 去生活记录（生活记录） |
| L-1 | 日记列表为空（v5 后书页空态，常量保留） | 还没有日记 / （空 description 不渲染） | — |
| L-4 | 资料库空 | 还没有资料 / （空 description 不渲染） | 添加资料 |
| L-5 | 资料库筛选无结果 | 这个科目还没有资料 / 试试其他科目 | 查看全部资料（重置筛选） |
| L-6 | 项目作品列表为空 | 还没有项目作品 / （空 description 不渲染） | 添加项目作品 |
| D-1 | 日记详情未命中 | 找不到这篇日记 / 它可能已设为草稿，或链接有误。 | 返回生活记录 |
| D-2 | 项目作品详情未命中 | 找不到这个项目作品 / 它可能已经下线，或链接有误。 | 返回项目作品列表 |
| C-1 | 公共空间无帖 | 还没有帖子 / 来发第一帖吧 | 发帖 |
| C-2 | 帖子无评论 | 还没有评论 / 来说点什么吧 | （聚焦输入框） |
| F-1 | 无好友 | 还没有好友 / 去公共空间找同路的伙伴 | 去公共空间 |
| F-2 | 无好友申请 | 没有新的申请 / 有申请时会出现在这里 | — |
| M-1 | 无会话 | 还没有会话 / 去公共空间找一个搭子。 | 去公共空间 |
| M-2 | 会话无消息 | 打个招呼吧 / 发第一条消息，聊聊今天的进度 | （聚焦输入框） |
| N-1 | 无通知 | 暂无通知 / 有新消息时会出现在这里。 | — |
| B-1 | 无勋章 | 还没有勋章 / 多参与公共空间与内容分享，勋章会出现在这里。 | 去生活记录 |

### 5.2 加载态

- 沿用 `SkeletonBlock` 基础块与 `aria-busy` / `aria-hidden`；业务骨架：`SkeletonPostList`、`SkeletonPostDetail`、`SkeletonCard`；其余页面用 `SkeletonBlock` 组合。
- 骨架高度与内容高度接近，避免跳动；SSR 首屏不出现骨架（服务端 await）——已落地的 R6–R10 页面通过 `useAsyncData` + `if (import.meta.server) await` 实现。

### 5.3 错误态

| 码 | 场景 | 标题 / 文案 | 操作 |
| --- | --- | --- | --- |
| E-1 | 数据加载失败 | 内容暂时没有加载出来 / 请稍后刷新页面重试。 | 重新加载（不整页刷新） |
| E-2 | 服务端/未知错误（含 403 错误页） | 页面暂时打不开 / 请稍后刷新重试。 | 重新加载（@retry 或整页刷新） / 回到首页 |
| E-3 | 无权限（403） | （未单独实现，沿用 E-2 错误页呈现；管理员权限 403 由中间件触发） | — |
| D-3 | 帖子/内容已删除或不可见 | 帖子已删除或不可见 / 它可能已被作者删除或平台处理。 | 返回公共空间 |

- 文案单一来源：`constants/states.ts`（R3/R6/R8 扩展，R10 仅追加公告卡相关，无新空态码）。
- 每个页面保持唯一 h1：错误态/空态/骨架态用 sr-only h1 兜底（沿用 D-020）。
- 表单错误用内联提示（`aria-describedby` + `role="alert"`），不用 toast 替代字段级错误。

### 5.4 优先级

**错误 > 空 > 骨架 > 内容**；独立数据区块各自判定，一个区块错误不影响其他区块。

## 6. 文档索引与版本

| 文档 | 当前版本 | 状态 |
| --- | --- | --- |
| `docs/PROJECT_BRIEF.md` | v3.8 | v10 更新 |
| `docs/IA.md` | v4.1 | 本文件（F4 同步） |
| `docs/DATABASE.md` | v3.13 | F4 迁移 0015（31 张表，0000–0015） |
| `docs/DESIGN_SYSTEM.md` | v2.16 | 苔绿窗台主题 + F4 |
| `docs/DECISIONS.md` | v1.49 | 追加 D-055（F4） |
| `docs/PROGRESS.md` | v4.10 | v1–v10 全部收口并上线；T1–T6、P0–P3、F1–F4 本地完成 |
| `docs/HANDOFF.md` | v4.7 | 交付说明 + 部署清单 + 管理后台六模块权限表 |
| `docs/ACCEPTANCE.md` | v4.7 | v10 验收 + 阶段 1–10 + U0–U4 + T1–T6 + P0–P3 + F1–F4 本地验收 |
| `docs/VISUAL.md` | v1.0 | 旧视觉方向，已被 DESIGN_SYSTEM 取代（历史保留） |
| `docs/SECRETS.md` | v2.0 | 部署密钥清单（含 Supabase 三项、v10 部署摘要与阶段加固密钥口径），令牌值保持占位 |
| `README.md` | v4.0 | 仓库说明与本地使用（苔绿窗台主题 + F1–F4） |