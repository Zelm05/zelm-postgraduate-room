# Zelm Postgraduate Room · 交付说明（HANDOFF）

> 阶段：v10（已上线）+ 阶段 1–10 加固 + U0–U4 / v2.11 历史主题 + T1–T6 苔绿窗台 + P0–P3 打磨 + F1–F4 功能增强（本地完成，部署轮另开）
> 文档版本：v4.7（遗留项、远程迁移口径与管理后台权限表同步）
> 状态：v10 已上线（2026-12-25，Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）；阶段 1–10、U0–U4、v2.11、T1–T6、P0–P3 与 F1–F4 均仅本地验证（133 测试 / typecheck 0 / build 1.36 MB / smoke 29 PASS），未部署
> 相关文档：[PROJECT_BRIEF](./PROJECT_BRIEF.md) · [IA](./IA.md) · [DATABASE](./DATABASE.md) · [DESIGN_SYSTEM](./DESIGN_SYSTEM.md) · [DECISIONS](./DECISIONS.md) · [PROGRESS](./PROGRESS.md) · [ACCEPTANCE](./ACCEPTANCE.md) · [SECRETS](./SECRETS.md)

## 1. 站点是什么

**Zelm Postgraduate Room**是一个面向考研伙伴的**考研交友学习社区**（Nuxt 3 SSR + Nitro `cloudflare_module`，运行在 Cloudflare Workers，数据存于 Cloudflare D1 单一库 `zelm-study-room`，29 张表）。**v7 在 v6 基础上把更换邮箱改为图形验证码人机验证（D-045）**：`POST /api/me/email` 不再发送邮件验证码，改收 `captcha_id` + `captcha_code`；新增公开接口 `GET /api/captcha`（132×44 SVG 图形验证码、4 位字母数字、不区分大小写、10 分钟有效、最多 5 次尝试、一次性消费）与 `human_checks` 表（迁移 0011）；`POST /api/me/email-code` 已删除，注册同样不做邮箱验证；(`server/utils/resend.ts` 保留但无调用方）。**v6（D-044）**：收紧页头（删「更多」下拉 / 全屏 / 浅薄荷主题，只留 `AppUserMenu` + `AppMobileNav`）、首页双 CTA 按登录态分流（已登录去 `/study-room/life`，未登录弹 `AuthDialog`）、生活记录只留唯一一本书且页面不出现「写一篇」、公共空间去版块分类改 4 tab（最新 / 最热 / 公开内容 / 我的）+ 真页码分页 + 站长置顶、弹窗居中、新增附件上传（Supabase Storage，迁移 0010 的 `attachments` 表）与工具页「站长推荐」快捷网页（`tool_shortcuts` 表）。v5 既有交付保持：站长 Zelm、新注册自动与站长互为好友、时光胶囊 / 情绪树洞入口下线（表保留）、全站 `AuthDialog` 弹窗（`/login` `/register` 404）、首页单屏、生活记录直接是书、聊天搜索加好友、`/tools` 6 卡 + 6 独立页：

- **三类内容（个人空间 + 公开内容 tab）**：生活记录（页面直接渲染摊开的 3D 书本，点书页即打开编辑器，空书第一页亦可点；v6 起页面不再出现「写一篇」字样；v5 删每日打卡）、资料库（政治 / 英语 / 数学 / 专业课四科筛选）、项目作品（URL 仍为 `/study-room/works`）。每类内容归属创建者（`user_id`）并带 `is_public` 开关；**列表页只展示自己的内容**（未登录显示登录引导），可新建、编辑、删除、切换公开；公开的内容（`published=1 AND is_public=1`）统一进入公共空间「公开内容」tab（`GET /api/public-feed`）。
- **附件上传（v6）**：日记 / 作品 / 帖子编辑器与资料库上传区（`AttachmentDropzone`）支持拖放或选择文件（图片 / PDF / Office / zip / txt / md / csv；单文件 ≤ 5MB，图片在前端压到 400KB 以内），经 `POST /api/attachments` 上传到 Supabase Storage（bucket 缺省 `zelm-attachments`），元数据存 `attachments` 表；正文末尾以标记行 `![name](url)` / `[name](url)` 引用，展示时图片渲染缩略图、其他格式给下载链接；设置页头像区新增「从电脑选择头像」（同管线，上传后立即 `POST /api/me/profile` 保存 `avatar_url`）。`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET` 未配置时上传与删除接口返回 503「存储服务尚未配置，请联系站长」（线上已配置 Supabase 三项：URL `https://iztysijwrzeobuqavudo.supabase.co`、bucket `zelm-attachments` 公开，2026-12-25 实测 `POST /api/attachments` 200 → 公共 URL 200 → `DELETE /api/attachments/:id` 200）。
- **工具页**：`/tools` 为 6 卡窗格，各自独立页 `/tools/pomodoro` `/tools/stopwatch` `/tools/todo` `/tools/week-plan` `/tools/breathing` `/tools/countdown`（每页顶部「返回工具」）；数据存 `localStorage`（统一封装 `composables/useToolStore.ts`），键 `dsh_tools:{userId|guest}:{tool}`；倒计时页读 `site_config['home.countdown.date']`（2027-12-18）。v6 起工具页顶部新增「站长推荐」快捷网页区（`GET /api/tool-shortcuts`，外链 `target="_blank" rel="noopener noreferrer"`）；仅站长可见新增 / 编辑 / 删除（`POST /api/tool-shortcuts`、`PUT/DELETE /api/tool-shortcuts/:id`），其他用户只读，空态显示「站长还没有添加推荐网页。」。
- **公共空间（v6）**：帖子广场 4 tab——最新 / 最热 / 公开内容 / 我的（`?tab=latest|hot|public|mine`，默认最新；「我的」需登录），真页码分页（`?page=N`，每页 10 条，`aria-label="分页"`，已删「加载更多」）；站长可在帖子详情点击「置顶 / 取消置顶」（`POST /api/posts/:id/pin`，普通用户 403「只有站长可以置顶帖子」），置顶帖在排序中优先并在卡片标题旁显示「置顶」徽标；已删发帖分区单选（`tags` 固定 `[]`）。帖子详情仍为评论 / 点赞 / 收藏 + 正文附件展示。
- **私信 / 通知**：任意同学之间可发起私信（不再要求好友；对方拉黑则 403，已有会话同样拦截）；聊天页会话列表顶部有搜索框（按昵称防抖搜索 `GET /api/users/search?q=`，限流 30/min/uid），结果可直接「加好友」（已是好友 / 已申请 不重复发）；异步私信（5 秒轮询，无 WebSocket）；通知中心（类型筛选、单条 / 全部已读）。
- **好友接口保留**：`/friends` 页面已下线（404）；`/api/friends`、`/api/friend-requests`、`/api/blacklist` 接口与名片页加好友 / 拉黑按钮保留；黑名单管理搬入设置页；新注册用户自动与站长（id 1，Zelm）互为好友（`register.post.ts`）。
- **个人主页 / 设置 / 勋章墙**：`/me` 我的主页、`/u/:userId` 公开名片（白名单字段）、`/settings` 个人信息（含 8 个预设 SVG 头像 + v6 的「从电脑选择头像」上传）+ 账号安全（修改密码 / 更换邮箱（v7 起人机验证图形验证码，无邮件）/ 黑名单）、`/me/badges` 9 枚勋章。**时光胶囊与情绪树洞的页面 / API / 组件 / 菜单入口在 v5 已全部删除**（`/time-capsules`、`/tree-holes` 404，`time_capsules`、`tree_holes` 表保留）。
- **管理后台**（`/admin`）：用户管理、内容管理（v5 收敛为帖子 / 评论两 tab）、站点配置（站长 owner 全权限；管理员 admin 只读用户 / 只读站点配置 / 内容审核删除）。
- **登录 / 注册（v5）**：全站弹窗 `components/AuthDialog.vue`（`composables/useAuthDialog.ts` 的 `openAuthDialog(mode, redirect, notice)`），`layouts/default.vue` 挂载一次；Esc 关闭、焦点管理、aria 语义；未登录访问受保护页留在当前 URL 并弹窗（`middleware/auth.ts`）；`/login` `/register` 页面已删除（404）。
- **公告卡**：v4 起首页与公共空间均不再渲染（`/api/announcements` 接口保留；seed 公告全部 `active = 0`）。

### 1.1 页面清单（v6：29 个页面文件；同 v5 结构，功能与文案按 v6 口径）

| 路由 | 文件 | 说明 |
| --- | --- | --- |
| `/` | `pages/index.vue` | 首页：单屏零滚动（倒计时胶囊 + 字标 + 副标题 + slogan + 双 CTA）；v6 双 CTA 按登录态分流（已登录 → `/study-room/life`，未登录弹 `AuthDialog`） |
| `/tools` | `pages/tools/index.vue` | 工具窗格：顶部「站长推荐」快捷网页区（外链新窗口；仅站长可增删改）+ 6 张卡（番茄钟 / 正计时 / 待办 / 周计划 / 4-7-8 呼吸 / 考研倒计时卡），点击进入各自独立页 |
| `/tools/pomodoro` 等 6 页 | `pages/tools/{pomodoro,stopwatch,todo,week-plan,breathing,countdown}.vue` | 六工具独立页，顶部「返回工具」；共享 `composables/useToolStore.ts` |
| `/study-room/life`、`/study-room/life/:slug` | `pages/study-room/life/*` | 生活记录：只留唯一一本书（`BookViewer`；点书页即打开编辑器，空书第一页同样可点；v6 页面不出现「写一篇」字样；v5 删每日打卡）；详情页书本摊开双页 + 作者操作 |
| `/study-room/resources` | `pages/study-room/resources/index.vue` | 资料库：列表页仅我的空间；四科筛选；编辑弹窗可上传资料文件自动填链接（v6） |
| `/study-room/works`、`/study-room/works/:slug` | `pages/study-room/works/*` | 项目作品：列表页仅我的空间；详情页书本摊开双页 + 作者操作 |
| `/community` | `pages/community/index.vue` | 公共空间（v6：四 tab 最新 / 最热 / 公开内容 / 我的 + 真页码分页 `?page=`；无公告卡、无「加载更多」） |
| `/community/new` | `pages/community/new.vue` | 发帖（需登录；v6 删分区单选，新增附件上传 `AttachmentDropzone`） |
| `/community/:postId` | `pages/community/[id].vue` | 帖子详情（评论 / 点赞 / 收藏；正文附件展示；v6 站长可见「置顶 / 取消置顶」） |
| `/chat` | `pages/chat/index.vue` | 私信单页双栏（`?with=` 直达、`?conv=` 打开会话、5 秒轮询）+ 顶部昵称搜索框加好友（v5）（需登录） |
| `/notifications` | `pages/notifications/index.vue` | 通知中心（`?type=` 筛选）（需登录） |
| `/me` | `pages/me/index.vue` | 我的主页（需登录） |
| `/me/badges` | `pages/me/badges/index.vue` | 勋章墙（需登录） |
| `/u/:userId` | `pages/u/[userId].vue` | 公开名片（游客可读；登录后可加好友 / 发消息 / 拉黑） |
| `/settings` | `pages/settings/index.vue` | 设置：个人信息（8 预设头像 + v6「从电脑选择头像」上传）+ 账号安全（修改密码 / 更换邮箱（v7 人机验证图形验证码）/ 黑名单）（需登录） |
| ~~`/time-capsules`~~ | 已删除（v5） | 时光胶囊入口下线，404；表 `time_capsules` 保留 |
| ~~`/tree-holes`~~ | 已删除（v5） | 情绪树洞入口下线，404；表 `tree_holes` 保留 |
| ~~`/login`、`/register`~~ | 已删除（v5） | 改为全站 `AuthDialog` 弹窗；直接访问 404 |
| `/admin` | `pages/admin/index.vue` | 管理后台概览（仅 owner / admin） |
| `/admin/users` | `pages/admin/users/index.vue` | 用户管理（站长可改角色 / 状态 / 删除；管理员只读） |
| `/admin/content` | `pages/admin/content/index.vue` | 内容管理（v5 收敛为帖子 / 评论 两 tab，删除确认） |
| `/admin/site-config` | `pages/admin/site-config/index.vue` | 站点配置（v4 收敛为 8 键白名单：site.title / site.slogan / site.description / home.hero.subtitle / home.hero.note / home.hero.slogans / home.countdown.date / nav.items；仅站长可改） |
| 404 / 错误 | `error.vue` | 404 找不到页面 / 非 404 显示 E-2 |

### 1.2 核心功能与 API 概览

- 读接口（公开可读为主）：`GET /api/public-feed`（v4：三表公开内容聚合分页）、`/api/announcements`（保留，前端不再渲染）、`/api/site-config`、`/api/posts`、`/api/posts/:id`、`/api/posts/:id/comments`、`/api/diaries`、`/api/diaries/:slug`、`/api/resources`、`/api/works`、`/api/works/:slug`、`/api/users/:id`（公开名片，白名单字段）。v5 删除 `/api/checkins`、`/api/checkin-items`、`/api/time-capsules*`、`/api/tree-holes*`；新增登录后读接口 `GET /api/users/search?q=`（昵称关键词，返回公开字段 id/nickname/avatar_url/signature + relation friend|pending|none，排除自己与双向黑名单，最多 10 条，30/min/uid）。
- 三类内容个人空间（v3 V2）：`GET /api/diaries|resources|works?scope=mine` 仅当前登录用户自己的全部内容（含草稿 / 私有，未登录 401）；无 scope 为公开广场（`published=1 AND is_public=1`）；写接口 `POST /api/diaries|resources|works`、`PUT /api/diaries/:slug|resources/:id|works/:slug`、`DELETE /api/…`（归属校验在服务端）。完整清单见 DATABASE.md §16。
- 登录后读接口：`GET /api/auth/me`、`/api/friends`、`/api/friend-requests`、`/api/conversations`、`/api/conversations/:id/messages`、`/api/notifications`、`/api/me/badges`、`/api/blacklist`、`/api/users/search`、`/api/admin/*`。
- 账号安全（v3 V4；v7 改邮箱改人机验证）：「POST /api/me/password」不变（旧密码校验 → 弱密码 / 相同拒绝 → 更新哈希 → 删全部会话 + 清 cookie）；v7 起 `GET /api/captcha`（公开，返回 `{ id, image:"data:image/svg+xml;base64,…", expiresInSeconds:600 }`，4 位字母数字、不区分大小写、10 分钟有效、最多 5 次尝试、通过即消费；30/min/IP）；`POST /api/me/email` body `{ new_email, captcha_id, captcha_code }`（错误 422「人机验证不正确」/ 失效或过期 422 / 次数过多 429「尝试次数过多，请刷新后重试」/ 占用 409 → 更新邮箱，不轮换会话）；`POST /api/me/email-code` 与 `email_verify_codes` 表不再使用（接口已删除，表保留）。
- 限流（v3 V3）：`server/middleware/rate-limit.ts` + `server/utils/rate-limit.ts`（D1 `rate_limits` 表 UPSERT，超限 429「操作过于频繁，请稍后再试」+ `Retry-After`）：注册 5/h/IP、登录 10/15min/IP + 账号、发帖 20/10min/uid、建会话与发消息 30/min/uid + 20/min/IP、改密 5/15min/uid、v7 `GET /api/captcha` 30/min/IP、`POST /api/me/email` 10/15min/账号、v5 用户搜索 30/min/uid（旧发码 / 验证邮箱限流已移除）。
- v6 新增接口：`POST /api/attachments`（登录；multipart `file` + `kind`，≤5MB，MIME / 魔数校验，上传 Supabase Storage 并写 `attachments` 行，未配置 503「存储服务尚未配置，请联系站长」）、`DELETE /api/attachments/:id`（本人或 owner；先删对象再删行）、`POST /api/posts/:id/pin`（仅 owner，body `{pinned:0|1}`，普通用户 403「只有站长可以置顶帖子」）、`GET /api/tool-shortcuts`（公开）、`POST /api/tool-shortcuts` / `PUT /api/tool-shortcuts/:id` / `DELETE /api/tool-shortcuts/:id`（仅 owner，403「仅站长可执行该操作」）。限流：attachments 上传 20/10min/uid、删除 30/10min/uid，pin 60/10min/uid，tool-shortcuts 写 60/10min/uid。
- 写接口全部 `POST` 或 `PUT/DELETE` 按白名单（见 `server/middleware/api-readonly.ts`，完整清单见 DATABASE.md §16）。
- 认证：自建邮箱 + 密码（PBKDF2-HMAC-SHA256，Web Crypto，零依赖），HttpOnly + SameSite=Lax cookie `zelm_session`，会话存 `sessions` 表。
- 角色：`owner` 站长 / `admin` 管理员 / `user` 平台用户；访客可浏览公开内容。

### 1.3 技术栈

- Nuxt 3（Vue 3，SSR）+ Nitro，生产 preset `cloudflare_module`；Tailwind CSS + `assets/css/tokens.css`（浅薄荷 v2 设计 token）。
- Cloudflare D1（SQLite）binding `DB`；Workers Assets binding `ASSETS`（`.output/public`）。
- 原生 SQL 参数化查询（`queries/*.ts`）+ 原生 `.sql` 迁移（`migrations/0000–0011`）；**不引 drizzle**（P-005 已关闭）。Supabase Storage 走原生 fetch（`server/utils/supabaseStorage.ts`，不引 SDK）。
- 依赖仅三个：`nuxt`、`@nuxtjs/tailwindcss`、`tailwindcss`；未引 ORM / UI 库 / Web Font / `@nuxt/image` / WebSocket / 邮件 SDK（Resend / Supabase Storage 均走原生 fetch）。

## 2. 本地怎么跑

前置：Node ≥ 20（本项目在 Node 24 / npm 11 下验证），wrangler 4.x（见 §2.2）。

### 2.1 最短路径

```bash
npm install                       # postinstall 自动执行 nuxt prepare 生成 .nuxt 类型
npm run db:migrate:local          # 本地 D1 应用 migrations/0000–0011（29 表）
npm run db:seed:local             # 本地 D1 灌入 seeds/seed.sql（幂等：先清空 29 表再插固定 id）
npx nuxt dev --port 3020 --host 127.0.0.1   # 开发服务器（cloudflare-dev 模拟，注入 event.context.cloudflare.env.DB）
```

- 本地 D1 数据落在 `.wrangler/state`（已 gitignore）。重灌干净数据只需再执行一次 `npm run db:seed:local`。
- 本地联调改邮箱（v7）：无需任何邮件配置——`GET /api/captcha` 返回图形验证码，直接填 4 位字符即可；`RESEND_*` 环境变量不再被读取。
- 本地联调附件上传：设 `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET`（可选 `SUPABASE_API_URL` 指向本地 mock）；不设时 `POST /api/attachments` 返回 503「存储服务尚未配置，请联系站长」。
- 生产构建 + Workers 运行时本地预览：

```bash
npm run build                     # 产出 .output/server/index.mjs 与 .output/public/
npm run preview                   # wrangler dev（默认 8787，绑定 .output 与本地 D1）
npx wrangler deploy --dry-run     # 只校验配置与打包，不部署
```

### 2.2 wrangler 目录联接

本仓库 `node_modules/wrangler` 是指向全局 wrangler 的目录联接（未写进 package.json，不新增依赖）。换机或 CI 需重建：

```powershell
npm i -g wrangler
New-Item -ItemType Junction -Path node_modules/wrangler -Target "$env:APPDATA\npm\node_modules\wrangler"
```

或直接使用全局 `wrangler` 命令；`npx wrangler` 在未安装时会从 npm 获取。wrangler 缺失时输出中文可能乱码，不影响本地 D1 数据。

### 2.3 关键脚本（package.json）

| 脚本 | 命令 | 说明 |
| --- | --- | --- |
| `dev` | `nuxt dev` | 本地开发（加 `--port 3020` 为本项目常用端口） |
| `build` | `nuxt build` | 生产构建 `cloudflare_module` |
| `preview` | `wrangler dev` | Workers 运行时本地预览构建产物 |
| `deploy` | `wrangler deploy` | 部署到 Cloudflare Workers（需登录 / Token） |
| `db:migrate:local` | `wrangler d1 migrations apply DB --local` | 本地迁移 |
| `db:migrate:remote` | `wrangler d1 migrations apply DB --remote` | 远程迁移（部署轮使用） |
| `db:seed:local` | `wrangler d1 execute DB --local --file seeds/seed.sql` | 本地重灌种子（幂等） |
| `db:seed:remote` | `wrangler d1 execute DB --remote --file seeds/seed.sql` | 远程重灌种子（**会清空远程 29 表**，部署轮谨慎） |

### 2.4 seed 自带账号（仅本地演示）

- 站长（owner）：`admin@example.com`（昵称 Zelm）——初始密码由部署时进程环境变量 `OWNER_INITIAL_PASSWORD` 注入并哈希写入 seed，明文不落盘；上线后需改密
- 演示用户：`user1@example.com`（阿柚）、`user2@example.com`（小满）、`user3@example.com`（南栀），密码 `TestPass123!`
- 上线前**必须改密并删除演示账号**（见 §3）。

### 2.5 seed 定稿值（v7）

- v6 seed（`seeds/seed.sql`）：`site_config` 10 行（9 个白名单键 + `resources.subjects`）：`site.title` = Zelm Postgraduate Room；`nav.items` 7 项含 `tools`；`resources.subjects` 四类 politics/english/math/major；`home.countdown.date` = 2027-12-18；`diaries` / `resources` / `works` 三表不灌样例；`attachments` / `tool_shortcuts` 0 行；`announcements` 全部 `active = 0`；`checkins` / `checkin_items` / `time_capsules` / `tree_holes` 不灌样例（表与 DELETE 保留）。
- 账号与关系：users 4（id1 `admin@example.com` 昵称 `Zelm`，哈希由 `OWNER_INITIAL_PASSWORD` 注入生成；user1/2/3 演示账号密码 `TestPass123!`）；`friendships` 5 行 `(1,2)(1,3)(1,4)(2,3)(2,4)`；`friend_requests` 2、`messages` 4；黑名单 1 条示例。
- 帖子 3 条：`tags` 均为 `[]`、`pinned = 0`（v6 去分区）；勋章 9 枚 + `user_badges` 3 行；v7 起 seed 开头 DELETE 增 `human_checks`（共 29 表），v7 未重灌远程 seed。

## 3. 上线前必须做（清单）

1. **改站长密码**：`admin@example.com`（Zelm）的初始密码为部署时环境变量注入的初始值，线上立即登录 → `/settings` →「账号安全 → 修改密码」（成功后该账号全部会话被吊销，需用新密码重新登录）。
1a. **v7 人机验证部署（已执行，2026-12-25）**：远程 D1 已备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v7/zelm-study-room-before-v7.sql`（32472 字节 / 107 INSERT）、应用 `0011_v7_email_captcha.sql`（3 commands）、`build` + `deploy` 完成 → **Version ID `4ab20e10-eac7-4a00-9493-a54a6976ec72`**（首次 `15da4227-7cbd-4028-b4ce-d7f196283925` 因 SVG 中文 base64 未用 UTF-8 报 500，修复后二次部署）；回滚点 v6 `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`；线上已复验 `/api/captcha` 200、错码 422、正确码改邮箱 200、一次性消费 422、改回原邮箱 200、`/api/me/email-code` 405。
1b. **v6 统一部署（历史，2026-12-25）**：远程已备份 D1（`C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v6/zelm-study-room-before-v6.sql`）、应用 `0010_v6.sql`、重灌 v6 seed、build + deploy 完成（Version ID `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`，回滚点 `7a8acb3c-2273-4676-abaa-d356428c42f6`）；后续重部署沿用 `npm run db:migrate:remote` → 按需 `npm run db:seed:remote`（会清空 28 表，慎用）→ `npm run build` → `npm run deploy`。
2. **清演示数据**：`user1/2/3@example.com` 三个演示账号及示例帖子 / 黑名单按需清理（不要对生产直接跑 `db:seed:remote`，除非确认要重灌示例数据）；v5 起时光胶囊 / 情绪树洞 / 每日打卡入口已下线，无需再清这两类。
2b. **v5 新增待办**：站长用新初始密码登录后确认胶囊显示 `Zelm`、好友列表含全部非站长用户（user1/2/3）且不含自己；v5 部署时测试账号已清（users 4、sessions 0、rate_limits 0）。
3. **核对 `wrangler.toml`**：`database_id` 必须是目标 Cloudflare 账号下的 D1 ID（当前为 `9cc127cb-8c75-4b6d-9d03-429ca0f80daa`，v3 V5 核对）；`name = zelm-postgraduate-study-room`。
4. **远程迁移与种子**：`npm run db:migrate:remote`（远程已应用到 0014，0015 仅本地应用，部署轮需先备份再应用）；需要 seed 时 `npm run db:seed:remote`（会清空 29 张 seed 表）。
5. ~~配置邮件~~（v7 起不再需要）：改邮箱已改为人机验证图形验证码，不发送邮件；`RESEND_API_KEY` / `RESEND_FROM_EMAIL` 可保留或删除；`server/utils/resend.ts` 保留但无调用方。
5b. **配置附件存储（v6，可选；线上已配置）**：Supabase 控制台 → Storage → New bucket（名称 `zelm-attachments`，勾选 Public）→ 在 Workers 配置 `SUPABASE_URL` 与 `SUPABASE_SERVICE_ROLE_KEY`（推荐用 `npx wrangler secret put`），可选 `SUPABASE_BUCKET` 覆盖桶名；未配置时 `POST /api/attachments` / `DELETE /api/attachments/:id` 返回 503「存储服务尚未配置，请联系站长」，其余功能不受影响。
6. **构建与部署**：`npm run build` → `npm run deploy`（环境变量 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` 仅经进程环境变量或控制台 Secrets，不落盘）。
7. **远程复验**：核对首页单屏零滚动 + 双 CTA 分流（已登录 → `/study-room/life`，未登录弹 `AuthDialog`）/ 页头无「更多 / 全屏 / 浅薄荷主题」/ `/tools` 站长推荐 + 六格 + 6 子页 / 生活记录唯一一本书、无「写一篇」/ 公共空间四 tab（最新 / 最热 / 公开内容 / 我的）+ 页码 + 站长置顶 + 发帖无分区 / 弹窗居中 / 上传（配置后）或 503（未配置）/ 聊天页搜索加好友 / 注册自动与站长互为好友 / 我的空间三列表页 / 被拉黑 403 / 改密 / 改邮箱 / 管理后台 / `/time-capsules` `/tree-holes` `/login` `/register` 404。
8. **公告与站点配置**：用站长进入 `/admin/site-config` 核对站点标题、导航（7 项）、倒计时等键（v4 已移除 home.hero.title / footer.note / online.fallback / community.recommend.rule）。
9. **已知遗留**（非阻塞）：私信无 WebSocket（聊天页搜索加好友 v5 已做）、注册不做邮箱验证、`public/images` 与 `public/files` 无真实图片 / 文件（预设头像为 8 个 SVG）、限流基于 D1 计数（无内存加速）；通知分页、勋章自动发放、举报审核与数据看板、工具云同步与我的收藏已于 F1–F4 本地完成、未部署；`time_capsules` / `tree_holes` / `checkins` / `checkin_items` 表保留但无入口与 API；线上 Supabase 三项已配置（v7 前补齐并实测 200），Resend 两项未配置（v7 起改邮箱已改图形验证码，不再发邮件）；v6 线上未重跑 headless 浏览器五档视口 / console / hydration 复测（HTTP 与 API 已复验）。

## 4. 管理后台使用说明

入口 `/admin`（需登录且 `role` 为 `owner` 或 `admin`；平台用户访问返回 403 错误页）。

| 路径 | 站长 owner | 管理员 admin |
| --- | --- | --- |
| `/admin` | 概览：数据卡片 + 六模块快捷入口 | 只读概览（只读提示） |
| `/admin/users` | 用户列表（分页 10 条）：设为管理员 / 撤销管理员、禁用 / 启用、删除（软删脱敏）；**不可操作站长本人** | 只读列表（无操作按钮） |
| `/admin/content` | 帖子 / 评论 / 日记 / 资料 / 作品五 tab 分页搜索与删除，二次确认（v5 删树洞 / 胶囊） | 同站长，可审核删除 |
| `/admin/announcements` | 发布、编辑、启停与删除站点公告 | 同站长，可管理 |
| `/admin/site-config` | 站点配置白名单表单（v4 收敛键集），可保存 | 只读，提示「站点配置仅站长可编辑」 |
| `/admin/reports` | 举报单待处理 / 已处理 / 已驳回筛选与审核（F4，本地未部署） | 同站长，可审核 |
| `/admin/dashboard` | 只读聚合 7 指标（用户数、7 日帖子/评论、今日活跃、附件数与体积、限流命中；F4 本地未部署） | 同站长，只读 |

- 接口权限：`requireOwner`（角色 / 状态 / 站点配置写）、`requireAdminOrOwner`（内容删除 / 列表）、`assertNotOwner`（不可对站长操作）。所有写接口在 `server/middleware/api-readonly.ts` 白名单登记，其余写请求 405。
- 站点配置键（`constants/admin.ts` `SITE_CONFIG_FIELDS`，v4 收敛为 8 项）：`site.title`、`site.slogan`、`site.description`、`home.hero.subtitle`、`home.hero.note`、`home.hero.slogans`、`home.countdown.date`、`nav.items`（7 项主导航显示名）；已移除 `home.hero.title`、`footer.note`、`online.fallback`、`community.recommend.rule`。`resources.subjects`（四科清单）存于 `site_config` 供前端/seed 使用，不在后台表单编辑。
- 初始站长：`admin@example.com`（Zelm），初始密码由部署时环境变量 `OWNER_INITIAL_PASSWORD` 注入（**上线后立即改密**）。

## 5. 研究生专区（旧预留入口）

- v2 R3 起旧「研究生专区」占位入口、提示组件与路由已整体移除，**不碰、零残留**（导航与首页不出现预留槽位）。
- 后续如需「研究生专区」，由用户自行按 IA §2 的约定新增独立板块：新增 `pages/<板块>/` + `constants/routes.ts` 路由 + 导航项（`nav.items` 配置或 `DEFAULT_NAV_ITEMS`）+ 对应 `queries/` 与 GET API（公开读走 `api-readonly` 自动放行）；不改现有表结构与契约即可扩展。
- 工程标识 `zelm-postgraduate-study-room`（package / wrangler）与 `composables/useSiteConfig.ts` 中 `LEGACY_TITLES`（把旧站名归一显示为当前品牌名）为历史工程标识 / 展示层兼容，不属于页面文案。

## 6. 文档索引

| 文档 | 版本 | 用途 |
| --- | --- | --- |
| `docs/PROJECT_BRIEF.md` | v3.8 | 项目定位、目标、角色权限、功能域、约束（v10 已上线） |
| `docs/IA.md` | v4.1 | 信息架构、路由表、数据→页面映射、页面规格、三态文案（F4 同步） |
| `docs/DATABASE.md` | v3.13 | 31 表结构（含 6 张遗留表标注）、迁移 0000–0015、seed 定稿（v10）、API 清单、安全约束 |
| `docs/DESIGN_SYSTEM.md` | v2.16 | 设计 token、排版、栅格、组件与 §5.3 约束（苔绿窗台主题 + 昼夜循环背景 + 苔绿箭头光标 + P0–P3 打磨 + F4） |
| `docs/DECISIONS.md` | v1.49 | D-001~D-055 决策、P-005 已关闭、索引 |
| `docs/PROGRESS.md` | v4.10 | v1–v10 全部收口，v10 已上线；T1–T6、P0–P3、F1–F4 本地完成 |
| `docs/ACCEPTANCE.md` | v4.7 | 全站验收报告（F1–F4 + P0–P3 + T6 + T1–T5 + U0–U4 + 阶段 1–10 + v10/v9 历史记录） |
| `docs/HANDOFF.md` | v4.7 | 本文：交付说明 + 部署清单 + 管理后台六模块权限表 + 部署记录（§7.0d v10 + §7.0e 加固 + §7.0f U 轮 + §7.0g v2.11 + §7.0h T1–T5 苔绿窗台） |
| `docs/SECRETS.md` | v2.0 | 部署密钥 / 资源清单（值不入库，含 §15 阶段加固密钥口径） |
| `docs/VISUAL.md` | v1.0（历史） | v1 视觉记录（参考） |
| `README.md` | v4.0 | 仓库说明与本地使用（苔绿窗台主题同步） |

## 7. 部署记录

### 7.0a v7 人机验证部署（2026-12-25，已执行）

> 详见 `docs/DECISIONS.md` D-045。改邮箱由 Resend 邮件验证码改为图形验证码人机验证（不发送邮件、注册亦不做邮箱验证）。

1. ✅ **本地**：本地迁移已含 `0011_v7_email_captcha.sql`（`human_checks` 表，本地 29 表）；`npm run db:seed:local` exit 0；`nuxt prepare` + `NODE_ENV=production npm run build` exit 0（1.15 MB / 371 kB gzip）；`wrangler deploy --dry-run` exit 0。
2. ✅ **远程备份**：`C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v7/zelm-study-room-before-v7.sql`（32472 字节 / 107 INSERT）。
3. ✅ **whoami / 迁移**：Account 735d…f01711；`migrations list --remote` 仅差 `0011_v7_email_captcha.sql` → `apply` 成功（3 commands，✅）；未触碰 `auth-db`；未重灌 seed。
4. ✅ **部署**：首次 `npm run deploy` → Version ID `15da4227-7cbd-4028-b4ce-d7f196283925`（`GET /api/captcha` 500：SVG 中文 aria-label 直接 `btoa` 抛 InvalidCharacterError）；改 `server/utils/captcha.ts` 用 `TextEncoder` + `toBase64Utf8` 后重建并二次 deploy → 线上 **Version ID `4ab20e10-eac7-4a00-9493-a54a6976ec72`**；**回滚点 v6 `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`**。
5. ✅ **线上复验**：`GET /api/captcha` 200（id / image / expiresInSeconds，SVG 解出 4 字符）；user1@example.com 登录 200；错码 422「人机验证不正确」；正确码改邮箱 v7test@example.com 200；复用同一 captcha 422「人机验证已失效，请刷新后重试」；新码改回 user1@example.com 200；`POST /api/me/email-code` 405；`/`、`/settings`、`/api/tool-shortcuts`、`/api/public-feed`、`/community`、`/study-room/life` 均 200。
6. ✅ **清理**：删除 v7tmp-token.txt / v7tmp-verify.mjs / v7-build.log；保留备份目录。Worker Secrets：`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET` / `RESEND_API_KEY`（后者 v7 起无调用方）。
7. ⚠️ **待用户执行**：站长改密；按需清理 user1/2/3 演示账号与示例帖；五档视口 / console / hydration 线上 headless 复测仍可作为后续补测。

### 7.0 v6 统一覆盖部署（2026-12-25，已执行）

> 详见 `docs/DECISIONS.md` D-044。一次覆盖：头部去冗余入口、首页双 CTA、生活记录唯一一本书、公共空间重做（去分类 / 最新最热 / 真翻页 / 站长置顶）、弹窗居中、附件上传（Supabase Storage，迁移 0010）、工具页站长推荐快捷网页。

1. ✅ **本地**：`npm run db:migrate:local`（已最新）→ `npm run db:seed:local` exit 0；`nuxt prepare` + `NODE_ENV=production npm run build` exit 0（`.output` 1.15 MB / 371 kB gzip）；`wrangler deploy --dry-run` exit 0；首构建报 `Cannot resolve "../utils/db" from "server/api/tool-shortcuts/index.get.ts"`，修成 `../../utils/db` 后通过。
2. ✅ **远程备份**：`C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v6/zelm-study-room-before-v6.sql`（30321 字节 / 399 行 / 95 INSERT）。
3. ✅ **whoami / 迁移**：Account 735d…f01711；`migrations list --remote` 仅差 `0010_v6.sql` → `apply` 成功（8 commands）；未触碰 `auth-db`。
4. ✅ **远程种子**：`d1 execute DB --remote --file seeds/seed.sql` → 核对 u=4、d=0、r=0、w=0、p=3（pinned=0）、att=0、sc=0、fr=5、s=0、announcements active=0、nav.items 7 项、site.title Zelm Postgraduate Room。
5. ✅ **部署**：`npm run deploy` exit 0 → 首次 Version ID `bc752f4f-64f4-4ded-aebe-f9963bc38e08`（2026-12-25T06:43:09Z）；文案修正（ContentEditorDialog 标题「写日记」）后重建并二次 deploy → 线上 **Version ID `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`**；**回滚点 `7a8acb3c-2273-4676-abaa-d356428c42f6`**（v5）；更早 `9e94d060-b69b-4888-8f80-83a4d583b09f`（v4）/ `87a18f81-d98d-458f-95d7-489b0c0f2ac0`（v3）。
6. ✅ **线上复验**（HTTP）：200——`/`、`/tools` 与 6 子页、`/community`（`?tab=hot` / `?tab=public`）、`/community/1`、`/study-room/life`、`/study-room/resources`、`/study-room/works`、`/api/public-feed`、`/api/tool-shortcuts`、`/api/announcements`、`/api/posts?tab=latest`、`/api/posts?sort=hot`；404——`/tree-holes` `/time-capsules` `/login` `/register` `/nope-404`、`GET /api/attachments`；断言——首页无「更多 / 全屏 / 浅薄荷主题」与「研友自习室」、life 无「写一篇」、tools 含「站长推荐」与 6 链接、community 四 tab 且无「加载更多」、public-feed 返回 items 数组、tool-shortcuts 空数组；权限——匿名写 401、user1 置顶 403「只有站长可以置顶帖子」、user1 快捷网页写 403「仅站长可执行该操作」、user1 `GET /api/friends` 200、`GET /api/posts?tab=mine` 200、`GET /api/users/1` 200；上传——登录 user1 multipart 返回 503「存储服务尚未配置，请联系站长」。注册临时账号 id=13 → `GET /api/friends` 返回 `[1]`，测试后重灌远程 seed 复位（u=4、d=0、r=0、w=0、p=3、att=0、sc=0、fr=5、s=0）。
7. ⚠️ **待用户执行**：① Supabase 建公开 bucket `zelm-attachments` 并配 `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`（+ 可选 `SUPABASE_BUCKET`）；② Resend 两项（改邮箱 503）；③ 站长改密、按需清理 user1/2/3 演示账号与示例帖；④ 五档视口 / console / hydration 的 headless 浏览器复测本轮未在线上重跑。

### 7.0a v5 统一覆盖部署（2026-12-24，已执行）

> 详见 `docs/DECISIONS.md` D-043。一次性合并：v4 已上线后的站长 Zelm / 新初始密码 / 默认好友 + v5 六项改造（去胶囊树洞、登录注册弹窗、首页单屏、生活记录直接是书并删打卡、发帖四分类、聊天搜索加好友、工具拆 6 页）。

1. ✅ **本地**：`nuxt prepare` + `NODE_ENV=production nuxt build` exit 0（1.11 MB / 355 kB gzip）；`wrangler deploy --dry-run` exit 0；本地 D1 seed 后 users 4（id1 Zelm）、friendships 5、三内容表 0、checkins/time_capsules/tree_holes 0、announcements active 0、site_config 10 键；本地 E2E 50 PASS / 0 FAIL；Edge CDP UI 全过（console error 0）。
2. ✅ **远程备份**：`C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v5/zelm-study-room-before-v5.sql`（34793 字节 / 427 行 / 123 INSERT；含 resources 与 users 快照）。
3. ✅ **whoami / 迁移核对**：Account 735d…f01711；`migrations list --remote` → No migrations to apply（0000–0009 已全应用，0009 于 v4 轮已应用）；未触碰 `auth-db`。
4. ✅ **远程种子**：`d1 execute DB --remote --file seeds/seed.sql` → rows_written 242 / changes 140 / num_tables 27；核对 users 4（id1 Zelm admin@example.com）、diaries/resources/works 0、posts 3（新分类 tags）、friendships 5、checkins/time_capsules/tree_holes 0、announcements active 0、site_config 10 键、sessions 0。
5. ✅ **构建与部署**：`wrangler deploy` exit 0 → **Version ID `7a8acb3c-2273-4676-abaa-d356428c42f6`**（2026-12-24T11:42:38Z）；**回滚点 `9e94d060-b69b-4888-8f80-83a4d583b09f`**（v4 线上）；更早 `87a18f81-d98d-458f-95d7-489b0c0f2ac0`（v3）/ `6fa07333-049d-4e7f-b01f-94e449c962e1`。
6. ✅ **线上复验**（live.mjs 30 PASS / 1 FAIL，FAIL 为测试口径：SSR 文本 home-deck 命中 2 次系 hydration payload 重复，实为单 deck）：`/` 200 含 Zelm、无敬请期待 / 在线人数 / 最近生活记录 / 打卡；`/tools` 与 6 子页 200；`/community?tab=public`、`/api/public-feed` 200；`/api/users/search` anon 401；`/time-capsules` `/tree-holes` `/login` `/register` `/friends` 404；anon `/chat /settings /me /notifications /community/new /admin` 200 + auth-dialog；`/api/announcements` items []；线上注册临时用户（id 12）成功且 `/api/friends` 含 Zelm、search Zelm relation friend、无邮箱泄露。测试后再次远程重灌 seed 清除测试账号：users 4（Zelm / 阿柚 / 小满 / 南栀）、sessions 0、rate_limits 0、email_verify_codes 0、friendships 5。
7. ⚠️ **待用户执行**：站长用新初始密码登录后在 `/settings` 改密；按需清理演示账号 user1/2/3 与示例帖；Resend 两项 secret 仍未配置（`POST /api/me/email-code` 503）。

### 7.0b v4 覆盖部署（2026-12-24，已执行）

> 详见 `docs/DECISIONS.md` D-042。

1. ✅ **远程 D1 备份**：`C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v4/zelm-study-room-before-v4.sql`（37519 字节 / 435 行 / 132 INSERT；含 resources 5、site_config 13、users 4、diaries 5、works 4）。
2. ✅ **远程迁移**：`migrations list --remote` 仅差 `0009_v4_resource_subjects.sql`；`apply` 成功（9 commands）。
3. ✅ **远程种子**：`d1 execute DB --remote --file seeds/seed.sql` → rows_written 347、num_tables 27；users 4、diaries 0、resources 0、works 0、announcements active 0、friendships 5、friend_requests 2、messages 4、site_config 10；nav.items 7 项含 tools、home.countdown.date 2027-12-18、owner 昵称 Zelm。
4. ✅ **构建**：`NODE_ENV=production npm run build` exit 0（1.19 MB / 372 kB gzip）；`wrangler deploy --dry-run` exit 0。
5. ✅ **部署**：`wrangler deploy` exit 0 → Version ID `9e94d060-b69b-4888-8f80-83a4d583b09f`（回滚点 `87a18f81-d98d-458f-95d7-489b0c0f2ac0`，更早 `6fa07333-049d-4e7f-b01f-94e449c962e1`）。
6. ✅ **线上复验**：/ /tools /community /community?tab=public /study-room/{life,resources,works} /login /register 200；/chat /settings /admin 302；未知路径 404；首页无「研友自习室」「最近生活记录」「在线人数」；`/api/public-feed` 200 空；`/api/announcements` 200 `{items:[]}`；未登录写接口 401。
7. ✅ **追加断言**：`admin@example.com` + 初始密码（环境变量注入）登录 200、昵称 Zelm、旧密码 401、`/api/admin/users` 200；站长 `/api/friends` = [4,3,2]（全部非站长、不含自己）；注册临时账号后其 `/api/friends` = [1]（自动与站长互为好友）。测试账号与会话已清理（users 4、friendships 5、sessions 0）。
8. **遗留（待用户执行）**：站长改密、清理演示账号、配置 Resend 两项。

### 7.1 v3 覆盖部署（2026-12-23，已执行）

> 详见 `docs/DECISIONS.md` D-040。以下保留为记录，供回滚 / 重部署参考：

1. ✅ **确认 Cloudflare 账号 / 登录**：`npx wrangler whoami` exit 0（Account 735d…f01711，Account API Token）。
2. ✅ **确认 D1**：`npx wrangler d1 list` → `zelm-study-room` = `9cc127cb-8c75-4b6d-9d03-429ca0f80daa`（未动 `auth-db`）。
3. ✅ **远程迁移**：迁移前待应用 0006 / 0007 / 0008；`npx wrangler d1 migrations apply DB --remote` 后全部 applied（再次 list →「No migrations to apply」）。
4. ✅ **远程种子**：`npx wrangler d1 execute DB --remote --file seeds/seed.sql` → rows_written 434、num_tables 27；抽查 site.title = Zelm Postgraduate Room、nav.items 6 项、home.hero.title = 坐下来、users 4、posts 3、diaries 5、resources 5、works 4、announcements 2、badges 9、rate_limits 0、email_verify_codes 0。
5. ✅ **构建**：`NODE_ENV=production npm run build` exit 0；`npx wrangler deploy --dry-run` exit 0。
6. ✅ **部署**：`npm run deploy` exit 0，Version ID `87a18f81-d98d-458f-95d7-489b0c0f2ac0`（回滚点 `6fa07333-049d-4e7f-b01f-94e449c962e1`）。
7. ✅ **远程复验**：公开路由（/、/study-room/life、/resources、/works、/community、/community/1、/tree-holes、/u/2、/login、/register）200；`/friends` 404；`/community/9999`、`/u/99999` 404；`/me`、`/settings`、`/chat`、`/admin` 302 → 登录；avatar-1..8.svg 200。线上 API E2E：注册 / 登录 / 非好友建会话与发消息 / 拉黑后 403 / 改密吊销会话 / 限流 429 / 改邮箱 503 / 管理后台权限差 / 三类内容个人空间（草稿匿名 404）/ 8 SVG；线上浏览器 E2E：首页品牌与公告卡、导航 6 项无好友、replace 不回退、UI 登录、设置页三段与预设头像、console 0、hydration 0。
8. ✅ **回写文档**：DECISIONS v1.34（D-040）、PROGRESS v3.5、HANDOFF / ACCEPTANCE / IA / PROJECT_BRIEF / README / SECRETS 全部升 v3 终版。**待用户执行：改站长密码、清理演示账号、配置 Resend 两项。**
9. **回滚准备**：保留上一版本 Deployments，或 `wrangler rollback`；D1 变更前导出 `wrangler d1 export zelm-study-room --remote --output=backup.sql`。

### 7.2 v2 覆盖部署（2026-12-22，历史记录）

> 详见 `docs/DECISIONS.md` D-035。

1. ✅ 确认 Cloudflare 账号 / 登录（Account 735d…f01711）与 D1 `zelm-study-room`。
2. ✅ 远程迁移 0002–0005；远程种子 47 queries / 344 rows written（v2 seed）。
3. ✅ `npm run build` → `npm run deploy`，Version ID `6fa07333-049d-4e7f-b01f-94e449c962e1`（回滚点 `35dc01d4-13c2-46e5-bba3-d7dc9798173c`）。
4. ✅ 线上复验：公开 10 路由 200、9 条受限 302、Edge CDP 端到端（注册 → 发帖 → 评论 → 加好友 → 接受 → 私信 → 通知已读 → 胶囊封存 → 树洞投递 → 勋章墙 → 设置保存 → 黑名单 → owner 进 /admin 四页并改 site.slogan 后还原；admin 只读 site-config 403）；console error 0、hydration 0。workers.dev 默认地址 `zelm-postgraduate-study-room.yz050930.workers.dev` 同结果（本机直连受 DNS 劫持，经代理正常）。

## 7.0b v8 部署记录（已执行，2026-12-25）

- 改动：昵称+密码登录 / 注册加确认密码（`composables/useAuth.ts`、`components/AuthDialog.vue`、`server/api/auth/login|register`）；`POST /api/me/profile` 昵称查重；迁移 `0012_v8_nickname_unique.sql`；六页去掉大标题与描述；`BookViewer` 跳转下移；删除 `POST /api/me/email`、`GET /api/captcha` 与 settings「更换邮箱」卡片（详见 DECISIONS D-046）。
- 备份：`C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v8/zelm-study-room-before-v8.sql`（35183 字节 / 453 行 / 118 INSERT）。
- 远程：apply 0012（2 commands ✅），未重灌 seed；`npm run deploy` → Version ID `3e7a7fab-c725-407c-94fc-2592b3e47842`；回滚点 v7 `4ab20e10-eac7-4a00-9493-a54a6976ec72`。
- 复验：核心页面 200 且 h1 为空；昵称登录 200 / 旧邮箱体 422；注册 422/409/200；新用户自动好友站长；测试账号已清理。

## 7.0c v9 部署记录（已执行，2026-12-25）

- 改动：好友即会话（虚拟项 `id=-peerId`）、头像可点（`AppSmartLink`）、隐私四开关与 `0013_v9_privacy.sql`、八选预设头像 `AvatarPicker`、全局隐藏滚动条、弹窗 `max-h-[calc(100vh-4rem)]`、`BookViewer` 跳转对齐与去点书页写文字、life 上方独立按钮。
- 本地：`nuxt prepare` + `NODE_ENV=production npm run build` exit 0（1.15 MB / 371 kB gzip）；`db:migrate:local` 0013 ✅；`db:seed:local` exit 0；`wrangler dev` 本地 21 项断言 PASS；`wrangler deploy --dry-run` exit 0。
- 备份：`C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v9/zelm-study-room-before-v9.sql`（38714 字节 / 464 行 / 130 INSERT）。
- 远程：apply 0013（5 commands ✅）→ 重灌 seed → `npm run deploy` exit 0 → Version ID `c17ad966-51cf-4981-9f80-c38398589332`；回滚点 v8 `3e7a7fab-c725-407c-94fc-2592b3e47842`；Supabase 配置保持原状；未碰 auth-db。
- 复验：核心页面 200、/login /register 404；线上注册（带头像）→ 好友虚拟会话 → 发消息 → 隐私开关（公开日记关闭后匿名 404）→ 头像点进名片 → profile 非法头像 422 / 预设 200 → privacy 非布尔 400；测试账号 id=15 与数据已清理（users=4）。

## 7.0d v10 部署记录（已执行，2026-12-25）

- 改动：修复作品/日记/发帖附件保存失败（`utils/attachments.ts` 读 `a.name ?? a.original_name`）；`AttachmentDropzone` 透出服务端原因；去「我的空间 · 」前缀；`BookViewer` 跳转示例日 2027-01-01；生活记录书页点击与 Enter/Space 创建（未登录登录后自动开弹窗）；心情改天气（`migrations/0014_v10_weather.sql` 重建 diaries、`site_config` weather、全链路改名）；删引导小字与 `EmptyState` 空 description；settings sr-only h1；回退优化 `isPrimaryNavPath`（详见 DECISIONS D-048）。
- 本地：`nuxt prepare` + `NODE_ENV=production npm run build` exit 0（1.15 MB / 370 kB gzip）；`db:migrate:local` 0014 ✅（9 commands）；`db:seed:local` exit 0；`wrangler deploy --dry-run` exit 0；`wrangler dev` 全路由、三态、键盘、上传与回退实测通过。
- 备份：`C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v10/zelm-study-room-before-v10.sql`（42477 字节 / 149 INSERT）。
- 远程：`migrations list --remote` 仅差 `0014_v10_weather.sql` → apply 成功（9 commands ✅）；远程 `site_config` `moods` 行 UPDATE 为 `weather`；未重灌 seed；`npm run deploy` exit 0 → **Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`**；回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`；Supabase 配置保持原状；未碰 auth-db。
- 复验：核心页面 200 与 HTML 快照无引导小字/「我的空间 ·」/「心情」；作品附件 png/jpg/pdf 上传 200 + 公共 URL 200 + D1 行 + 详情恢复；非法魔数 400、超 5MB 413；浏览器作品创建成功；owner 推荐链接增改删 200；聊天消息刷新后仍在；`BookViewer` placeholder 显示 2027-01-01；history.length 实测符合回退规范；测试数据已清理（u=4 w=0 att=2 m=4 c=5 sc=0 d=0）。

## 7.0e 阶段 1–10 框架层加固（本地完成，未部署，2026-12-26）

- 阶段 1–10 为框架层加固：限流补全（22 条规则）、安全响应头与分类缓存、惰性清理与私域 robots、导航单源 + typecheck/smoke 脚本 + CI、canonical 白名单 + sitemap、公告后台、通知未读与 5s 轮询、删除级联清理附件、后台内容 5 tab + 401 弹框、公开流 kind/q 契约收口 + 账号导出/注销。
- 未部署：线上仍 v10（Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）；下一轮部署前先 `npm test`、`npm run typecheck`、`NODE_ENV=production npm run build`、`npm run smoke:http` 确认全绿，再走 `wrangler deploy` 一次性覆盖（无新迁移、无 seed 改动）。
- 新增脚本：`npm run typecheck`（nuxt prepare + scripts/fix-import-types.mjs + vue-tsc --noEmit）、`npm run smoke:http`（scripts/smoke.mjs 直启 wrangler node 进程并 taskkill 清树，22 静态路由 200 + 单 h1 + 405/429 断言）。
- 新增/变更关键文件：`server/utils/{cleanup,attachment-cleanup,rate-limit-rules,write-route-registry}.ts`、`server/api/admin/announcements/**`、`server/api/me/{export.get,delete.post}.ts`、`server/api/notifications/unread-count.get.ts`、`queries/{account,announcements,admin,publicFeed,notifications,posts}.ts`、`composables/useNotificationUnread.ts`、`plugins/auth-expired.client.ts`、`pages/admin/announcements/index.vue`、`pages/settings/index.vue`、`layouts/default.vue`、`constants/{routes,nav,admin,social}.ts`、`nuxt.config.ts`、`tests/**`（13 文件 110 测试）。
- 数据库：无新迁移（仍 0000–0014）、无 seed 改动；6 张遗留表（checkin_items、checkins、time_capsules、tree_holes、email_verify_codes、human_checks）已在 `docs/DATABASE.md` 标注「已建表未启用」，导出/注销不读写这 6 表。
- 验收：`npm test` 13 文件 110 测试全绿；`npm run typecheck` exit 0；`npm run build` 1.24 MB / 397 kB gzip；`npm run smoke:http` 26/26 PASS；详见 `docs/ACCEPTANCE.md` §0「阶段 1–10 框架层加固验收结论」。

## 7.0f U0–U4 深色星空换肤 + 昼夜循环背景（本地完成，未部署，2026-12-30）

- 范围：U0 视觉规格确认（纯文档）→ U1 token 换肤（`assets/css/tokens.css` 第 1–9 节深色值 + `tailwind.config.ts` 变量→工具类映射）→ U2 全站语义类迁移（19 处 `text-surface`→`text-on-accent`、3 处遮罩 `bg-overlay/65`、表单 `bg-input-bg`、壳层 `border-border-glass/20`）→ U3 昼夜循环背景（新增 `utils/day-cycle.ts`、`components/DayCycleBackground.vue`、`tests/day-cycle.test.ts`，`layouts/default.vue` 挂在 `relative z-10` 内容层之前）→ U4 本地全站验收与文档回写。
- 改动面：42 个已有文件修改 + 3 个新文件 = 45 项；`git diff --stat` 286 insertions / 201 deletions；未改迁移（仍 0000–0014）、未改 seed / API 契约 / 依赖清单、未写密钥、未 commit / push / deploy。
- 本地验证：`npm run typecheck` exit 0；`npm test` 14 文件 118 测试全绿；`NODE_ENV=production npm run build` exit 0（Σ 1.25 MB / 400 kB gzip）；`npm run smoke:http` 26/26 PASS；预览 22 静态 + 6 动态路由 200/404 单 h1、无 hydration mismatch；对比度逐分钟峰值 `[29,33,63]` ≤ 上限 `[32,48,92]`，最低 12:13 ink 14.13 / soft 8.04 / faint 5.81 / accent 5.84；详见 `docs/ACCEPTANCE.md` §0「U 轮验收结论」。
- 文档：DESIGN_SYSTEM v2.10、DECISIONS v1.43（D-049）、PROGRESS v4.4、ACCEPTANCE v4.0、HANDOFF v4.0、README 索引；线上文档记录未动。
- 当前状态：本地已通过 U0–U4，**未部署**；线上仍是 v10 Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`（回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）。
- 下一步（独立部署轮，待用户明确指示后执行）：覆盖部署到既有 Worker `zelm-postgraduate-study-room`（域名 luminae.dpdns.org）；令牌只经环境变量注入、零落盘；部署前先核对远程迁移（`wrangler d1 migrations list DB --remote`，应无待应用）；部署后复验核心路由、无 hydration、对比度观感与回滚点。

## 7.0g v2.11 暖灯书房换色（本地，未部署，2026-12-30）

- **主题**：暖灯书房（夜自习室）深色主题——深胡桃木底 paper 14 12 10 / surface 26 23 20 / ink 245 238 224 / accent 224 170 90；配色改动只在 `assets/css/tokens.css` 与 `utils/day-cycle.ts` 两处（另同步 `tests/day-cycle.test.ts` 的断言常量）；不改布局、组件结构、API、迁移（仍 0000–0014）、seed 与依赖；未 commit / push / deploy。
- **改色注意事项**：`--color-on-cta` 与 `--color-on-accent` 都为深色 24 18 10（琥珀底上白字对比度不达标，深字 8.91；danger 上深字 6.42）；改色后必须同步 `tests/day-cycle.test.ts` 的 INK / INK_SOFT / INK_FAINT / ACCENT 与 MAX_R（[62, 52, 36]），并重跑 typecheck / test / build / smoke。
- **实测**：静态对比度 ink/paper 16.91、ink-soft/paper 11.09、ink-faint/paper 7.13、accent/paper 9.36、on-accent/accent 8.91、on-accent/danger 6.42、border-strong/paper 3.67、accent/surface-muted 7.65；昼夜 1440 点峰值 [55, 40, 27] ≤ 上限 [62, 52, 36]，最低 15:22：ink 12.28 / ink-soft 8.06 / ink-faint 5.18 / accent 6.80。`npm run typecheck` exit 0；`npm test` 14 文件 118 测试全绿；`NODE_ENV=production npm run build` exit 0（Σ 1.25 MB / 400 kB gzip）；`npm run smoke:http` 26/26 PASS。
- **文档**：DESIGN_SYSTEM v2.11、DECISIONS v1.44（D-050）、PROGRESS v4.5、ACCEPTANCE v4.1、HANDOFF v4.1、README 索引。
- **线上状态与下一步**：线上仍 v10（Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`），回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`，暖灯书房未部署；部署另开一轮，先 `wrangler d1 migrations list DB --remote` 核对远程迁移再覆盖部署，令牌只经环境变量注入、零落盘。

### 7.0h T1–T5 苔绿窗台主题整改（本地完成，部署轮另开，2026-12-30）

- 以 `D:\Prompt\theme-previews\03-moss-sill.html` 为基准，完成 T1 tokens 21 色与派生、T2 导航胶囊三列居中、T3 四时段昼夜循环（去窗台元素）、T4 4 条 data URI 苔绿箭头光标 hotspot `1 1`、T5.0 夜间 `--color-danger` / `--color-coral-text` 覆写与文档回写。
- 7 个代码文件：`assets/css/tokens.css`、`components/AppHeader.vue`、`components/BookPage.vue`、`components/BookViewer.vue`、`components/DayCycleBackground.vue`、`tests/day-cycle.test.ts`、`utils/day-cycle.ts`；文档 8 份：DESIGN_SYSTEM v2.12、DECISIONS v1.45（D-051）、PROGRESS v4.6、ACCEPTANCE v4.2、HANDOFF v4.2、README、DATABASE.md:430、IA.md:343。
- 验证：typecheck 0 / test 14 文件 119 / build Σ 1.26 MB (402 kB gzip) / smoke 26/26 PASS；§5.3 grep 14 项全白名单；cursor 声明 9 处、cursor:none 0；1440 分钟文本对比度最低 ink/bg1 13.18、含 orb 4.84；夜间 danger/card 6.64。
- 线上仍 v10（Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）；正式部署另开一轮，部署前先核对远程迁移，令牌只经环境变量注入、零落盘。

### 7.0i F1–F3 零迁移功能增强（本地完成，部署轮另开，2027-01-02）

- F1 搜索：utils/search.ts + queries/posts.ts q 过滤（LIKE ESCAPE）+ pages/community/index.vue 防抖 ?q= + 资料库/作品/生活记录三页客户端搜索（生活记录命中数/上一处/下一处 + BookViewer focusIndex 高亮）。
- F2 通知分页：queries/notifications.ts offset/total/hasMore、server/api/notifications/index.get.ts 默认 limit 20、pages/notifications/index.vue 底部翻页，未读数全量统计不随分页变化。
- F3 工具与聊天：composables/useToolStore.ts TOOL_KEYS/exportTools/importTools + 旧数据归一化；工具页导出/导入按钮与空态提示；待办编辑/排序/清空已完成/计数；周计划完成勾选/复制上周/清空本周；番茄钟当日计数/系统通知/25-5-15 循环提示；聊天草稿/重试/未读标题/日期分组/role=log。
- 验证：typecheck 0 / test 15 文件 128 / build Σ 1.31 MB (414 kB gzip) / smoke 26/26 PASS；§5.3 白名单 15 项；未 commit、未 push、未 deploy；线上仍 v10；停在 F4 决策点。

## 8. 交接备忘（不可破坏的约束）

- 单一 D1 库、单一 binding `DB`；原生 SQL 参数化查询 + 原生 `.sql` 迁移，不引 drizzle（P-005 已关闭）。
- 写接口只允许 `POST` / 登记的 `PUT` / `DELETE` 且必须登记在 `server/middleware/api-readonly.ts` 白名单（否则 405）；新增写接口同时评估 `server/middleware/rate-limit.ts` 限流登记。
- 角色 / 归属校验全部在服务端（`requireUser` / `requireAdminOrOwner` / `requireOwner` / `assertNotOwner`）；前端隐藏按钮不作为安全边界。
- 公开名片等对外接口只返回白名单字段，绝不返回 `email` / `password_*` / `token_hash` / 验证码哈希。
- 换主题只改 `assets/css/tokens.css`（+ tailwind 映射）；昼夜浅色色板同时由 `utils/day-cycle.ts` 与 `components/DayCycleBackground.vue` 驱动，色板微调改 `tokens.css` + `day-cycle.ts` 两文件（D-051 例外）；§5.3 禁 hex / `rgb()` / `box-shadow:` / `style=`（`Book*` 历史豁免）。附件只经 `POST /api/attachments` / `DELETE /api/attachments/:id` 进服务端 Supabase Storage，密钥仅运行时读取（`SUPABASE_SERVICE_ROLE_KEY` 永不下发浏览器）；新建 / 删除附件的写接口须登记 `api-readonly.ts` 与 `rate-limit.ts`。
- 不引 Web Font / `@nuxt/image` / ORM / UI 库；图片不入库（外链、`public/images/`，或 v6 起上传 Supabase Storage 后只存 URL 与 `attachments` 元数据行，不把二进制存进 D1）；不生成图片。
- 页面 / 组件不直接访问 DB（`getDb` / `.prepare` 只在 `queries/` 与 `server/`）；数据取数走 API + `useAsyncData`（SSR await）。
- 回退规范（v10，D-048）：`constants/routes.ts` 的 `isPrimaryNavPath(path)` 判定 7 个主导航（home/life/resources/works/community/chat/tools）——当前页与目标页都在主导航集内走 `replace`（`history.length` 不增长），其余一律 `push`；列表筛选/分页 query 级 `router.replace` 保留。
- 研究生专区旧入口不恢复；对外品牌名 **Zelm Postgraduate Room**（`LEGACY_TITLES` 兼容旧值）。