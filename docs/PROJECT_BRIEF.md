# Zelm Postgraduate Room · 项目纲要（PROJECT_BRIEF）

> 阶段：v10（已上线）
> 文档版本：v3.8
> 状态：v10 已上线（2026-12-25，Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）
> 相关文档：[DECISIONS](./DECISIONS.md) · [PROGRESS](./PROGRESS.md) · [IA](./IA.md) · [DATABASE](./DATABASE.md) · [DESIGN_SYSTEM](./DESIGN_SYSTEM.md) · [VISUAL](./VISUAL.md) · [HANDOFF](./HANDOFF.md) · [ACCEPTANCE](./ACCEPTANCE.md)

## 1. 定位

**Zelm Postgraduate Room**（英文品牌名，唯一对外名称；旧中文名「研友自习室」自 v3 V1 起作废，仅作历史工程标识保留）是一个面向考研伙伴的**考研交友学习社区**：可注册、可交流、可管理的有温度的学习社区。

一句话：**坐下来，一起上岸**——每个人自己的三类内容空间（生活记录 / 资料库 / 项目作品）+ 公共分享（帖子广场）+ 任意同学可发的私信 + 情绪陪伴，全部自托管在 Cloudflare 上。

- 产品名：Zelm Postgraduate Room（工程标识沿用 `zelm`；站点显示名以 `site_config` 的 `site.title` 为准，seed 定稿 = Zelm Postgraduate Room）。
- 形态：响应式 Web 应用（SSR 首屏 + 客户端交互），不提供移动 App。
- 部署：Cloudflare Workers（Nitro `cloudflare_module`）+ Cloudflare D1，单一 Worker 承载页面与 API。

## 2. 核心目标

| # | 目标 | 说明 |
| --- | --- | --- |
| 1 | 个人内容空间 | 生活记录（页面直接是唯一一本摊开的 3D 书，点书页即打开当天编辑器；v5 删每日打卡；v6 去 v5 的「写一篇」文案，并支持正文附件）、资料库（政治 / 英语 / 数学 / 专业课四科筛选）、项目作品：三类内容各归其主（`user_id`），列表页只展示自己的内容（我的空间），每人在自己的空间增删改查、草稿与公开开关（`is_public`），公开的内容统一进入公共空间「公开内容」tab（`/api/public-feed`，v4） |
| 2 | 公共分享 | 公共空间：帖子广场、帖子详情（评论 / 点赞 / 收藏）、发帖 |
| 3 | 好友与聊天 | 好友关系（申请 / 接受 / 删除 / 黑名单）保留接口与名片页入口；**私信对所有同学开放**（不再要求好友，被拉黑则 403）；异步私信（D1 存储 + 5 秒轮询，不做 WebSocket）、通知中心（v3 V3） |
| 4 | 情感陪伴 | （v5 起时光胶囊与情绪树洞入口下线，表 `time_capsules` / `tree_holes` 保留；情感陪伴由公共空间、私信、通知承载） |
| 5 | 角色管理 | 站长 / 管理员 / 平台用户三级角色；管理后台（用户管理、内容管理、站点配置；不做公告/勋章/举报/看板） |
| 6 | 成长激励 | 勋章墙（9 枚，展示已获得/未获得，无自动发放）等轻量正反馈；每日打卡 v5 已删、在线人数胶囊已撤下（v4） |
| 7 | 账号安全 | 改密码（旧密码校验 + 吊销全部会话）、更换邮箱（v7 起人机验证图形验证码：4 位字符 SVG、10 分钟有效、最多 5 次尝试、一次性消费，通过后直接更换，不再发送邮件验证码、不轮换会话）、8 个预设 SVG 头像、从电脑上传头像、黑名单管理在设置页（v3 V1/V4/V7） |
| 8 | 学习工具 | `/tools` 窗格 6 卡，点击进入各自独立页：番茄钟、正计时、待办、周计划、4-7-8 呼吸、考研倒计时卡；数据存 `localStorage`，按用户 id（未登录 `guest`）隔离，统一封装 `composables/useToolStore.ts`（v5）；v6 在工具页上方加「站长推荐」快捷网页区（公开读取，站长可增删改外链） |

## 3. 用户角色与权限边界

| 角色 | 取值（`users.role`） | 说明 | 权限边界 |
| --- | --- | --- | --- |
| 站长 | `owner` | 站点拥有者，唯一 | 全部权限：管理后台、角色授予（管理员）、站点配置、公告、封禁/解封、内容审核、数据库级维护 |
| 管理员 | `admin` | 由站长在管理后台授予/撤销 | 管理后台：用户**只读**（无改角色/状态/删除按钮）、内容审核删除（帖子/评论，v5 删树洞/胶囊）、站点配置**只读**（仅站长可改）；不可查看用户密码哈希、不可授予他人管理员 |
| 平台用户 | `user` | 注册后的普通用户 | 浏览公开内容；在自己的空间增删改查生活记录 / 资料库 / 项目作品（草稿与公开开关）；发布/删除自己的帖子与评论、点赞收藏；加好友与黑名单；**给任意同学发私信**（被拉黑则不可）；发树洞与回复（可匿名）；写/开启自己的时光胶囊；修改自己的资料、头像、密码与邮箱；举报未做 |

**访客（未登录）**：可浏览首页、公共空间帖子与「公开内容」tab（只读）、工具页（本机存储）；生活记录 / 资料库 / 项目作品三列表页只展示自己的内容，未登录显示登录引导（生活记录显示空书 + 点书弹登录）；登录/注册为全站弹窗 `AuthDialog`（v5，`/login`、`/register` 页面已删）；不可发帖、评论、加好友、私信、进入「我的 / 设置 / 聊天 / 通知」。访问受限页跳转登录页并保留 `redirect` 参数。

**权限判定统一在服务端**：每个写接口先 `requireUser(event)` / `requireAdminOrOwner(event)` / `requireOwner(event)`（角色判定；R9 新增 `assertNotOwner` 防越权操作站长），再校验资源归属。前端隐藏按钮只是体验，不作为安全边界。全站写接口只允许 POST 且登记在 `server/middleware/api-readonly.ts`；高频写接口登记在 `server/middleware/rate-limit.ts`（D1 `rate_limits` 表，超限 429 + Retry-After）。

## 4. 功能域清单

| 功能域 | 页面 / 路由（详见 IA） | 数据表（详见 DATABASE） | 状态 |
| --- | --- | --- | --- |
| 首页 | `/`（单屏零滚动：倒计时胶囊 + 字标 + 副标题 + slogan + 双 CTA；v5 删第二屏「敬请期待」与切换状态机；无公告条、无功能图标行、无在线胶囊、无最近日记） | site_config | 已落地（v5 单屏） |
| 生活记录 | `/study-room/life`、`/study-room/life/:slug` | diaries | v6：唯一一本书 + 日期跳转，点书页写当天日记（无「写一篇」字样）；支持正文图片缩略图 / 其他格式下载链接 |
| 资料库 | `/study-room/resources` | resources | v4：列表页仅我的空间；四科筛选 politics/english/math/major（迁移 0009） |
| 项目作品 | `/study-room/works`、`/study-room/works/:slug` | works | v3 V1 改名（URL 不变）；v4：列表页仅我的空间；详情页书本摊开双页 + 作者操作 |
| 公共空间 | `/community`、`/community/:postId`、`/community/new` | posts、comments、post_likes、post_favorites + 三内容表（公开内容 tab） | v6：4 tab（最新 / 最热 / 公开内容 / 我的）+ 真页码分页，发帖去分区（`tags: []`），站长可在详情页置顶，正文支持附件 |
| 工具 | `/tools` 窗格 + `/tools/pomodoro` `/tools/stopwatch` `/tools/todo` `/tools/week-plan` `/tools/breathing` `/tools/countdown`（导航第 7 项） | localStorage（`dsh_tools:{userId\|guest}:{tool}`） | v5 拆页 |
| 好友接口（无页面） | `/api/friends`、`/api/friend-requests`、`/api/blacklist`；他人名片页保留加好友/拉黑 | friendships、friend_requests、banned_users | v3 V1：`/friends` 页面下线；v4：黑名单仍在设置页 |
| 私信聊天 | `/chat`（单页双栏，`?with=` 直达、`?conv=` 打开会话；5 秒轮询） | conversations、conversation_members、messages | v3 V3：对任意同学开放，被拉黑 403 |
| 通知中心 | `/notifications`（`?type=` 筛选、单条/全部已读） | notifications | 已落地（R7） |
| 我的 / 个人主页 | `/me`、`/u/:userId`（公开名片只返回白名单字段） | users、posts、checkins、friendships、user_badges | 已落地（R8） |
| 设置 | `/settings`：个人信息（昵称/头像/签名/简介/目标院校专业 + 8 个预设头像）、账号安全（修改密码 / 更换邮箱 / 黑名单） | users、email_verify_codes、banned_users | v3 V1/V4 |
| ~~时光胶囊~~ | 已删除（v5）：`/time-capsules` 404，页面 / API / 组件 / 菜单入口均无 | time_capsules（表保留） | 下线（D-043） |
| ~~情绪树洞~~ | 已删除（v5）：`/tree-holes` 404，页面 / API / 组件 / 菜单入口均无 | tree_holes（表保留） | 下线（D-043） |
| 勋章墙 | `/me/badges`（9 枚全部列出，已获得高亮/未获得灰显） | badges、user_badges | 已落地（R8） |
| 登录注册 | 全站弹窗 `AuthDialog`（`openAuthDialog`，无独立页面；`/login` `/register` 404） | users、sessions | v5 改弹窗（D-043） |
| 管理后台 | `/admin`、`/admin/users`、`/admin/content`（v5 仅 帖子/评论 两 tab）、`/admin/site-config` | users、posts、comments、s、site_config | 已落地（R9） |
| 404 / 错误 | `error.vue` + 各页错误态（E-1/E-2/D-3） | — | 已落地 |

## 5. 维护与存储

- 唯一数据库：Cloudflare D1（binding 名 `DB`）；六张既有表 `site_config`、`checkin_items`、`diaries`、`checkins`、`resources`、`works` 保留，v6 起共 28 张表（v3 后新增 0007 `rate_limits`、0008 `email_verify_codes`、0010 `attachments` / `tool_shortcuts`；见 DATABASE v3.7）；全程原生 SQL 参数化查询 + 原生 `.sql` 迁移（P-005 已关闭，不引 drizzle）。
- 附件与图片：二进制不入 D1。v6 起经 `POST /api/attachments` 上传到 Supabase Storage（原生 fetch，`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET`，默认桶 `zelm-attachments`），D1 `attachments` 表只存元数据（owner_id / kind / mime / size_bytes / storage_path / original_name），正文附件以 `![name](url)` / `[name](url)` 标记行存进正文末尾；未配置时返回 503「存储服务尚未配置，请联系站长」。单文件 ≤5MB；图片头像非 GIF 超过 400KB 会在浏览器压缩。其他头像仍可用外链或 8 个手写 SVG（`public/images/avatars/avatar-1..8.svg`）。
- 迁移：原生 `.sql` 文件 `migrations/0000–0010`（零新增依赖）：0006 三类内容归属与可见性、0007 限流表 `rate_limits`、0008 邮箱验证码表 `email_verify_codes`、0009 v4 重建 `resources`（subject 四类 CHECK + user_id + is_public + 4 索引，映射 stats→math、cs408→major）、0010 v6 增 `posts.pinned` + `attachments` + `tool_shortcuts`（8 commands）；种子在 `seeds/seed.sql`（v6 定稿：`site.title` = Zelm Postgraduate Room、7 项导航含 tools、四类科目、倒计时 2027-12-18、三内容表与公告无样例、`site_config` 10 键、posts 3 条 pinned=0 且 tags 空数组、attachments / tool_shortcuts 空、friendships 5 行含 (1,2)(1,3)(1,4)(2,3)(2,4)）。
- 认证：自建邮箱 + 密码（PBKDF2-HMAC-SHA256，Web Crypto API，零依赖），HttpOnly + SameSite=Lax 会话 cookie，会话存 `sessions` 表，可吊销（改密即删除该用户全部会话）。
- 邮件：v7 起改邮箱不再依赖邮件（`POST /api/me/email-code` 已删除，`server/utils/resend.ts` 保留但无调用方；`RESEND_API_KEY` Secret 可保留或按需删除），其它功能不受影响。
- 聊天：异步消息，D1 持久化，客户端定时轮询（未读数 + 增量消息），不做 WebSocket / Durable Objects。

## 6. 技术栈与硬约束

| 项 | 约束 |
| --- | --- |
| 框架 | Nuxt 3（Vue 3）SSR + Nitro `cloudflare_module`，运行于 Cloudflare Workers；不引入 Node 专属运行时依赖 |
| 样式 | Tailwind CSS（`@nuxtjs/tailwindcss`）+ `assets/css/tokens.css` 设计 token；**换主题只改 tokens.css**（+ tailwind 映射） |
| 数据库 | Cloudflare D1，单一 binding `DB`；SQL 参数绑定；角色/归属校验在服务端 |
| 认证 | Cloudflare 原生：D1 用户表 + 自建邮箱密码 + 会话 cookie（不接 Supabase Auth、不接第三方 OAuth；v6 用 Supabase 仅作 Storage 附件存储） |
| 依赖 | **零新增依赖**：密码哈希用 Web Crypto（PBKDF2）、图片校验用原生、不引 ORM、不引 Web Font、不引 UI 库 |
| 字体 | 仅系统字体栈，不引 Web Font / CDN 字体 / `@font-face` |
| 密钥 | `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID` 只经环境变量临时使用；`RESEND_API_KEY` / `RESEND_FROM_EMAIL`（v7 起不再必需）与 v6 的 `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET` 用 Worker Secrets 或本地环境变量（`event.context.cloudflare.env` 优先、`process.env` 兜底）；均不落盘不入库不入日志 |
| 路径 | 站内链接走 `ROUTES`；静态资源走 `ASSET_BASE`；`ROUTE_PREFIX = '/study-room'` 仅约束原内容站三页；全站跳转统一 `replace`（不回退历史栈，v3 V3） |
| 网络/部署 | 线上为 v6（Version ID `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`，回滚点 `7a8acb3c-2273-4676-abaa-d356428c42f6`（v5），更早 `9e94d060-b69b-4888-8f80-83a4d583b09f`（v4）/ `87a18f81-…`（v3））；当前构建 1.15MB / 371kB gzip，`wrangler deploy --dry-run` exit 0；部署已完成（2026-12-25，远程备份 + 0000–0010 + v6 seed + 覆盖部署 + 线上复验）。 |

## 7. 视觉方向（v6）

- 参考排版图 `D:/Prompt/排版参考ExamCrafts.png`（12 屏设计稿）：**浅薄荷绿 mesh 渐变 + 点阵纹理背景**、顶部**居中悬浮半透明胶囊导航**（7 项，`xl` 断点起显示，1024 宽用移动端菜单）、Home **超大圆润字标**（去 💖、去 🔥⚡✨ 等 emoji）、**双 CTA**（深墨主按钮 + 描边次按钮）；v5 首页只留一屏零滚动（五档视口 375/768/1024/1280/1440 实测无纵向滚动），页脚极简为一行版权。v6 头部去「更多」下拉 / 全屏按钮 / 浅薄荷主题切换，首页已登录主 CTA 直达生活记录、未登录弹 AuthDialog；详细 token 见 [DESIGN_SYSTEM v2.5](./DESIGN_SYSTEM.md)。
- 保留「暖白纸感」的 3D 书本（`Book*` 组件只消费 `--book-*` 与少量 surface 变量）；v4 改为默认摊开双页（每屏两页、纸页横线、书脊/书沟阴影），作者操作按钮直接放在书页上；v5 生活记录页直接渲染这本书（`BookViewer` `createLabel`）；v6 文案改为「点书页写日记」，页面上只保留唯一一本书。
- 动效：保留 `prefers-reduced-motion` 降级门禁；3D 书本三重条件开启；页面过渡只做轻量淡入。

## 8. 明确排除项（不做）

| 排除项 | 说明 |
| --- | --- |
| 其他未规划的独立专区 / 外来板块 | 不设入口、不设路由、导航与首页不出现预留槽位；用户日后可自行新增板块 |
| 支付 / 会员 / 打赏 / 广告 | 不做任何付费与商业化能力 |
| 移动 App / 小程序 | 只交付响应式 Web |
| Web Font / CDN 字体 | 只用系统字体栈 |
| 第三方 OAuth / 短信 / Supabase Auth | 只做自建邮箱 + 密码 + 会话 cookie；不做邮件验证码（v7 起改邮箱用人机验证图形验证码），注册也不做邮箱验证；v6 仅用 Supabase Storage 存附件，不用 Supabase Auth / 数据库 |
| WebSocket / 实时推送 | 异步私信 + 轮询 |
| ~~文件上传~~（v6 已放开） | v6 新增 `POST /api/attachments` / `DELETE /api/attachments/:id`，经 Supabase Storage 存附件（≤5MB，15 种格式，魔数校验；图片 >400KB 浏览器压缩）；支持日记 / 资源 / 作品 / 帖子正文附件与头像「从电脑选择头像」；8 个预设 SVG 与外链仍可用 |
| 私信群聊 / 语音视频 | 一对一私信 |
| 全文搜索 / 推荐算法 | 公共空间支持 tab 过滤与标签筛选；不做全文检索 |
| 数据导出 / 多语言 | 仅中文；不做导出 |
| 新增依赖 / 更换技术栈 | 全程零新增依赖 |

## 9. 协作约定

- 每个阶段：先读 `docs/` 核心文档 → 只推进当前阶段 → 完成后输出「改动清单 / 关键决策 / 问题 / 下一步」→ 停下等审查。
- 未经确认不新增依赖、不改技术栈；每个阶段完成后更新 `DECISIONS.md` 与 `PROGRESS.md`；文档冲突以最新 DECISIONS 为准。
- 当前状态：v10 已上线（2026-12-25，Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`）；部署记录见 `docs/HANDOFF.md` §7 与 `docs/DECISIONS.md` D-035 / D-040 / D-042 / D-043 / D-044 / D-048。

## 10. 阶段线（v2 R1–R11、v3 V1–V5、v4 全部、v5 / v6 单项均已收口；详见 PROGRESS）

| 阶段 | 名称 | 状态 |
| --- | --- | --- |
| R1–R10 | v2 重构（基线 / 数据库 / 换皮 / 首页 / API / 公共空间 / 好友私信通知 / 个人页 / 管理后台 / 收尾） | done |
| R11 | 全站验收与上线准备 | done（并入 R10；部署轮已上线） |
| V1 | 品牌定稿 / 去 💖 / 导航 6 项 / 作品改名项目作品 / /friends 下线 / 黑名单搬设置页 / OG meta | done |
| V2 | 三类内容个人空间（user_id + is_public，我的空间 / 公开广场 + CRUD API） | done |
| V3 | 私信放开（任意同学）+ 全站 replace 导航 + 限流（rate_limits 表 + 中间件） | done |
| V4 | 改密码（吊销全会话）/ 改邮箱（v3–v6 Resend 验证码；v7 起改人机验证图形验证码）/ 8 个预设 SVG 头像 | done |
| V5 | 文档总升版 + 远程迁移 0006–0008 + seed 重灌 + 覆盖部署 + 线上复验 | done |
| v4 | 品牌后续 + 7 项导航含工具 + 首页一屏 + 三列表我的空间 + 资料四科 + 书本双页 + site_config 8 键 + 站长 Zelm 与默认好友（D-041/D-042） | done（线上） |
| v5 | 取消胶囊树洞 / 登录注册弹窗 / 首页单屏 / 生活书删打卡 / 四分类 / 聊天搜索加好友 / 工具拆页 / 统一覆盖部署（D-043） | done（线上） |
| v6 | 头部精简 / 首页双 CTA / 生活记录唯一书 / 公共空间 4 tab 真翻页与站长置顶 / 弹窗居中 / Supabase 附件上传（迁移 0010）/ 站长推荐快捷网页 / 统一覆盖部署（D-044） | done（线上） |
| v7–v9 | 人机验证改邮箱→昵称密码登录 / 去六页大标题 / 好友即会话 / 隐私四开关 / 八选预设头像（0011–0013，D-045~D-047） | done（线上） |
| v10 | 作品附件保存失败修复 / D1 真读写复验 / 去「我的空间 · 」前缀 / 跳转示例日 2027-01-01 / 书页点击创建 / 心情改天气（0014）/ 删引导小字 / 设置页 sr-only / 回退优化（D-048） | done（线上） |

> 历史：v1 阶段 0–20 记录保留在 PROGRESS.md 末尾「v1 历史阶段记录（阶段 0–20，已收口）」；其设计结论（D-001 ~ D-024）对既有内容站继续有效，与后续文档冲突处以最新 DECISIONS 为准。