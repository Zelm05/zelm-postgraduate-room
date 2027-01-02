# Zelm Postgraduate Room

> 面向考研伙伴的**考研交友学习社区**：三类个人内容空间（生活记录直接是一本 3D 摊开的书 / 资料库四科 / 项目作品）、公共空间帖子广场（最新 / 最热 / 公开内容 / 我的四 tab，页码分页，站长可置顶）与「公开内容」（聚合日记 / 作品 / 资料）、任意同学可发的私信与通知、个人主页、设置（含修改密码 / 黑名单 / 8 个预设头像 / 从电脑上传头像）、学习工具（`/tools` 六卡 + 6 个独立工具页 + 站长推荐快捷网页）、勋章墙与管理后台（用户 / 内容 5 tab / 站点配置 / 公告管理 / 举报审核 / 数据看板）。v5 起时光胶囊、情绪树洞、每日打卡入口已下线（数据表保留，阶段 10 标注为「已建表未启用」）。阶段 1–10 框架层加固（本地完成，未部署）：安全响应头与分类缓存、全量写接口限流 + 429 结构化日志、过期数据惰性清理、私域 robots noindex、导航单源化 + typecheck/smoke 脚本、canonical 白名单 + sitemap、公告管理后台、通知未读计数与 5s 轮询、删除内容级联清理附件、401 自动弹登录框、后台内容 5 tab 分页搜索、公开流 kind/q 契约收敛 + 账号导出/注销。v6 新增正文附件与头像上传（Supabase Storage，5MB 上限、图片压缩到 400KB 内）、头部精简（去「更多」/全屏/浅薄荷主题）、首页双 CTA、生活记录唯一一本书、弹窗居中。
>
> Nuxt 3 + Nitro（`cloudflare_module`）构建，运行于 Cloudflare Workers，数据存于 Cloudflare D1（线上 29 张表 / 本地含 F4 迁移 0015 共 31 张表）。**v10 已上线**：**https://luminae.dpdns.org**（2026-12-25 作品附件保存失败修复、D1 真读写复验、去「我的空间 · 」前缀、跳转示例日 2027-01-01、书页点击创建、心情改天气（迁移 0014）、删引导小字、设置页头部、回退优化，Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`），更早 `e9e7048c`（v6）/ `9e94d060`（v4）/ `87a18f81`（v3））。

## 文档索引

| 文档 | 版本 | 用途 |
| --- | --- | --- |
| [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md) | v3.8 | 项目定位、目标、角色权限、功能域、约束（v10） |
| [docs/IA.md](docs/IA.md) | v4.1 | 信息架构、路由表、页面规格、状态文案（F4 同步） |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | v2.16 | 设计 token、排版、栅格、组件与 §5.3 约束（苔绿窗台主题 + 昼夜循环背景 + 苔绿箭头光标 + P0–P3 打磨 + F4 零新增硬编码色值） |
| [docs/DATABASE.md](docs/DATABASE.md) | v3.13 | 31 表结构（线上 29）、迁移 0000–0015（0015 仅本地）、seed 定稿（v10）、六张遗留表标注、导出/注销查询层、安全约束 |
| [docs/DECISIONS.md](docs/DECISIONS.md) | v1.49 | D-001 ~ D-055 决策、P-005 已关闭、D-049 深色星空、D-050 暖灯书房、D-051 T1–T5 苔绿窗台、D-052 T6 视觉修正、D-053 P0–P3 打磨、D-054 F1–F3 零迁移功能增强、D-055 F4 六项功能增强 |
| [docs/PROGRESS.md](docs/PROGRESS.md) | v4.10 | v1–v10 全部阶段收口；v10 已上线；T1–T6、P0–P3、F1–F4 本地完成、部署轮另开 |
| [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md) | v4.7 | 全站验收报告（v10 本地 + 线上 + 阶段 1–10 + U0–U4 + T1–T6 + P0–P3 + F1–F4 本地验收） |
| [docs/HANDOFF.md](docs/HANDOFF.md) | v4.7 | 交付说明、本地怎么跑、管理后台六模块说明、部署记录（§7，含 §7.0d v10 + §7.0e 加固 + §7.0f U 轮 + §7.0g v2.11 + §7.0h T1–T5 苔绿窗台） |
| [docs/SECRETS.md](docs/SECRETS.md) | v2.0 | 部署所需的密钥 / 资源清单（值不入库；含 Supabase 三项、v10 部署摘要、阶段加固密钥口径） |

> 当前状态：T1–T6 主题、P0–P3 打磨与 F1–F4 功能增强已本地完成、部署轮另开；线上仍为 v10（Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）。

## 技术栈

- Nuxt 3（Vue 3，SSR）+ Nitro，生产构建 preset `cloudflare_module`
- Tailwind CSS（`@nuxtjs/tailwindcss`）+ `assets/css/tokens.css`（苔绿窗台设计 token，换主题只改 tokens）
- Cloudflare D1（SQLite，binding `DB`）；Workers Assets（binding `ASSETS`，`.output/public`）
- 原生 SQL 参数化查询（`queries/*.ts`）+ 原生 `.sql` 迁移（`migrations/0000–0015`，0015 仅本地）；**不引 drizzle**（P-005 已关闭）
- 认证：自建邮箱 + 密码（PBKDF2-HMAC-SHA256，Web Crypto）、HttpOnly cookie `zelm_session`、会话表 `sessions`
- 改邮箱：v7 起图形验证码人机验证（`GET /api/captcha` + `POST /api/me/email`，`human_checks` 表，迁移 0011），不发邮件、无邮件依赖；`server/utils/resend.ts` 已删除（阶段 5，如需恢复见 DATABASE.md）
- 附件存储：Supabase Storage（原生 fetch，`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET` 运行时读取，线上已配置；未配置时上传 503「存储服务尚未配置，请联系站长」）
- 运行时依赖仅 `nuxt`、`@nuxtjs/tailwindcss`、`tailwindcss`（零新增；未引 ORM / UI 库 / Web Font / `@nuxt/image` / WebSocket）；阶段 4 起 devDependencies 增 `typescript`、`vue-tsc`、`@types/node`、`wrangler 4.123.0`（开发工具，不进运行时）

## 本地开发

前置：Node ≥ 20（本项目在 Node 24 / npm 11 下验证）、wrangler 4.x（见下方说明）。

```bash
npm install                 # 安装依赖（postinstall 自动执行 nuxt prepare 生成 .nuxt 类型）
npm run db:migrate:local    # 本地 D1 应用 migrations/0000–0015（31 表）
npm run db:seed:local       # 本地 D1 灌入 seeds/seed.sql（幂等：先清空 29 表再插固定 id）
npx nuxt dev --port 3020 --host 127.0.0.1   # 开发服务器（Nitro 自动按 cloudflare-dev 模拟，注入 event.context.cloudflare.env.DB）
```

> 本地 D1 数据落在 `.wrangler/state`（已 gitignore）。重灌干净数据只需再执行 `npm run db:seed:local`。
> 本地联调改邮箱（v7）：无需邮件配置，`GET /api/captcha` 返回图形验证码，填 4 位字符即可（`POST /api/me/email`）。
> 本地联调附件上传：设 `SUPABASE_URL`、`SUPABASE_SERVICE_ROLE_KEY`、`SUPABASE_BUCKET`（可选 `SUPABASE_API_URL`），bucket 需为公开读；不设时 `POST /api/attachments` 返回 503。

### 数据库命令（本地 / 远程）

| 命令 | 作用 | 说明 |
| --- | --- | --- |
| `npm run db:migrate:local` | `wrangler d1 migrations apply DB --local` | 本地应用 `migrations/*.sql` |
| `npm run db:seed:local` | `wrangler d1 execute DB --local --file seeds/seed.sql` | 本地灌入种子（先 DELETE 全部 29 表再插固定 ID；v6 定稿：`site.title` = Zelm Postgraduate Room、站长 Zelm 与 friendships 5 行（1-2/1-3/1-4/2-3/2-4）、7 项导航含 tools、站点配置 10 键、倒计时 2027-12-18、四科、帖子 3 条（pinned=0、tags 空数组）、三内容表与打卡/胶囊/树洞为 0、attachments/tool_shortcuts 0、公告全部 inactive） |
| `npm run db:migrate:remote` | `wrangler d1 migrations apply DB --remote` | 远程迁移（部署轮使用；`wrangler.toml` 的 `database_id` 必须为目标 D1） |
| `npm run db:seed:remote` | `wrangler d1 execute DB --remote --file seeds/seed.sql` | 远程灌种子（**会先清空远程 29 表**，请先确认；部署轮使用） |

### 遗留表（已建表未启用，阶段 10 标注）

- 6 张表结构就绪但当前业务代码零引用：`checkin_items`、`checkins`、`time_capsules`、`tree_holes`、`email_verify_codes`、`human_checks`（详见 [docs/DATABASE.md](docs/DATABASE.md) §六张遗留表）。
- 状态：不删表、不加迁移、seed 仍清空这 6 表；后续启用只需补 queries/API/页面（改列再追加迁移）。

### seed 自带账号（仅本地演示，上线前必须改密）

- 站长（owner）：`admin@example.com`（昵称 Zelm）——初始密码由部署时环境变量 `OWNER_INITIAL_PASSWORD` 注入并哈希写入 seed，明文不落盘；上线后需在 `/settings` 改密
- 演示用户：`user1@example.com`（阿柚）、`user2@example.com`（小满）、`user3@example.com`（南栀），本地演示密码 `TestPass123!`；每个新注册用户自动与站长（id 1）互为好友（`register.post.ts` INSERT OR IGNORE friendships）

### 其他脚本

| 命令 | 作用 |
| --- | --- |
| `npm test` | vitest 全量（13 文件 110 测试；prebuild 会先跑 api-whitelist） |
| `npm run typecheck` | `nuxt prepare` + `scripts/fix-import-types.mjs` + `vue-tsc --noEmit` |
| `npm run smoke:http` | 起本地 wrangler dev 做 26 项 HTTP 冒烟（路由 200/h1、405、限流 429），结束清进程树 |
| `npm run build` | `nuxt build`，产出 `.output/server/index.mjs` 与 `.output/public/` |
| `npm run preview` | `wrangler dev`，用真实 Workers 运行时本地起构建产物（默认绑定 `.output` 与本地 D1） |
| `npm run deploy` | `wrangler deploy`，部署到 Cloudflare Workers（需登录 / API Token） |
| `npx wrangler deploy --dry-run` | 只校验配置与打包，不部署 |

### wrangler 说明

- `wrangler` 已固定在 devDependencies（`4.123.0`，阶段 4 起），换机 `npm install` 即装好，直接 `npm run preview` / `npm run deploy` / `npm run smoke:http`。
- 阶段 4 另新增脚本：`npm run typecheck`（`nuxt prepare` → `scripts/fix-import-types.mjs` → `vue-tsc --noEmit`）与 `npm run smoke:http`（`scripts/smoke.mjs`，起本地 wrangler dev 做 26 项 HTTP 冒烟后清进程树）。
- `npx wrangler deploy --dry-run` 只校验配置与打包，不部署。

## 部署

> **当前状态（v10 已上线，T1–T6 苔绿窗台主题与视觉修正本地完成、部署轮另开）**：线上为 2026-12-25 的 v10 覆盖部署（Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）。阶段 1–10 的改动（安全头/缓存/限流/清理/robots/导航单源/typecheck+smoke/canonical+sitemap/公告后台/通知未读轮询/附件级联清理/401 弹框/后台 5 tab/导出注销）尚未部署，部署前先 `npm test` → `npm run typecheck` → `NODE_ENV=production npm run build` → `npm run smoke:http`。
> （历史 v6 部署摘要）v6 统一覆盖部署（Worker `zelm-postgraduate-study-room`，自定义域 **https://luminae.dpdns.org**，Version ID `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`，回滚点 `7a8acb3c-2273-4676-abaa-d356428c42f6`（v5），更早 `9e94d060-b69b-4888-8f80-83a4d583b09f`（v4）、`87a18f81-d98d-458f-95d7-489b0c0f2ac0`（v3）、`6fa07333-049d-4e7f-b01f-94e449c962e1`；远程 D1 备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v6/zelm-study-room-before-v6.sql`，已应用 0000–0010，灌入 v6 seed：users 4（id1 Zelm）、friendships 5、diaries/resources/works 0、checkins/time_capsules/tree_holes 0、attachments/tool_shortcuts 0、announcements active 0、posts 3（pinned=0）、nav.items 7 项含 tools、site_config 10 键、sessions/rate_limits 0）。后续部署沿用 `npm run db:migrate:remote` → 按需 `npm run db:seed:remote`（清空 28 表慎用）→ `npm run build` → `npm run deploy`。
> `wrangler.toml` 的 `database_id` 为 `zelm-study-room`（`9cc127cb-8c75-4b6d-9d03-429ca0f80daa`），`name = zelm-postgraduate-study-room`。
> 部署记录见 [docs/HANDOFF.md §7](docs/HANDOFF.md)（§7.0d v10、§7.0c v9、§7.0a v7、§7.0 v6）与 [docs/DECISIONS.md D-048](docs/DECISIONS.md)。
> ⚠️ 站长初始账号 `admin@example.com`（Zelm）的初始密码由部署时环境变量注入，**上线后必须立即在 `/settings` → 账号安全 → 修改密码改掉并清理演示账号**；v7 起改邮箱走图形验证码（无邮件）；v8 起邮箱不可改；Supabase Storage 三项 secret 未配置时上传返回 503（线上已配置）。

```bash
npm run db:migrate:remote   # 应用 migrations/0000–0014（远程已到 0014；新迁移追加即可）
npm run db:seed:remote      # 可选：会清空远程 29 表后重灌；生产按需只保留站点配置等
npm run build
npm run deploy              # wrangler deploy：Worker zelm-postgraduate-study-room + Assets(.output/public)
```

- 密钥只经进程环境变量（`CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`）或 Cloudflare 控制台 Secrets（`SUPABASE_URL`、`SUPABASE_SERVICE_ROLE_KEY`、`SUPABASE_BUCKET`；`RESEND_API_KEY` 仍在但已无调用方）使用，不落盘、不入库；清单见 [docs/SECRETS.md](docs/SECRETS.md)。
- 回滚：Cloudflare Deployments 选择历史版本，或 `wrangler rollback`；D1 变更前先 `wrangler d1 export zelm-study-room --remote --output=backup.sql`。
- GitHub → Workers 自动构建：Build command `npm run build`，Deploy command `npx wrangler deploy`，输出目录由 `wrangler.toml` 的 `main` 与 `[assets]` 决定。

## 已知占位项与遗留

| 项 | 状态 | 说明 |
| --- | --- | --- |
| v3 远程部署 | 已上线（2026-12-23） | https://luminae.dpdns.org，Version ID `87a18f81-d98d-458f-95d7-489b0c0f2ac0`；回滚点 `6fa07333-049d-4e7f-b01f-94e449c962e1`；部署记录见 docs/HANDOFF.md §7 |
| v4 部署 | 已上线（2026-12-24） | https://luminae.dpdns.org，Version ID `9e94d060-b69b-4888-8f80-83a4d583b09f`，回滚点 `87a18f81-d98d-458f-95d7-489b0c0f2ac0`；部署记录见 docs/HANDOFF.md §7.0b 与 DECISIONS D-042 |
| v5 统一交付 | 已上线（2026-12-24） | https://luminae.dpdns.org，Version ID `7a8acb3c-2273-4676-abaa-d356428c42f6`，回滚点 `9e94d060-b69b-4888-8f80-83a4d583b09f`；站长 Zelm + 默认好友 + 六项改造；部署记录见 docs/HANDOFF.md §7.0a 与 DECISIONS D-043 |
| v6 统一交付 | 已上线（2026-12-25） | Version ID `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`，回滚点 `7a8acb3c-2273-4676-abaa-d356428c42f6`；头部精简 + 首页双 CTA + 生活记录唯一书 + 公共空间 4 tab/排序/翻页/置顶 + 弹窗居中 + 附件上传 + 站长推荐；部署记录见 docs/HANDOFF.md §7.0 与 DECISIONS D-044 |
| 时光胶囊 / 情绪树洞 / 每日打卡 | 已下线（v5） | 页面、API、组件已删除；表 time_capsules / tree_holes / checkins / checkin_items 保留并标注为「已建表未启用」（阶段 10，见 docs/DATABASE.md）；`/time-capsules`、`/tree-holes` 404 |
| `/login` `/register` 页面 | 已删除（v5） | 登录/注册改为全站 `AuthDialog` 弹窗（`useAuthDialog`）；`/login`、`/register` 404；未登录访问受保护页留在原 URL 并弹窗 |
| 附件存储（Supabase Storage） | 已配置（v6） | 线上 Worker Secrets 已设 `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET=zelm-attachments`（公开读 bucket），上传与删除已实测；步骤见 docs/SECRETS.md §2.2 |
| 站长初始密码 / 演示账号 | 待用户执行 | 站长 Zelm 以昵称登录（原始邮箱 admin@example.com 仅数据库保留）；`user1/2/3@example.com` 演示账号按需清理 |
| Resend 线上配置 | 已废弃（v7/v8） | v7 起发送邮箱验证码不再使用，v8 起邮箱不可改，相关接口与页面已删除；`RESEND_API_KEY` 仍在 Worker Secrets，无调用方 |
| 公告管理后台 | 已做（阶段 6） | `/admin/announcements` 页面 + `/api/admin/announcements*` 五个接口（requireAdminOrOwner）；启用的公告在首页与公共空间顶部由 `AnnouncementBar` 渲染（SSR `useFetch` 进 payload），无公告不渲染；`GET /api/announcements` 仅返回 active=1 |
| 数据导出 / 注销账号 | 已做（阶段 10，未部署） | `/settings`「我的数据」：导出 JSON（`GET /api/me/export`）与注销（`POST /api/me/delete`，置 status=deleted、吊销会话、清附件、清 Cookie）；工具偏好与草稿仅存本机 localStorage |
| 举报 / 数据看板 / 勋章自动发放 | 未做 | 勋章仅展示 9 枚已获得 / 未获得 |
| 注册邮箱验证 | 已取消（v7/v8） | 注册为昵称 + 密码 + 确认密码，邮箱写占位地址；不再验证邮箱 |
| 好友页面 | 已下线（v3 V1） | `/friends` 404；`/api/friends`、`/api/friend-requests`、`/api/blacklist` 接口与名片页加好友 / 拉黑保留；黑名单在 `/settings` |
| `public/images`、`public/files` | 部分占位 | 预设头像 8 个 SVG 已提供；其余封面 / 文件仍占位，外链或上传可用 |
| 工程标识 | 历史保留 | `zelm-postgraduate-study-room`（package / wrangler）与 `LEGACY_TITLES` 为历史兼容，不属页面文案 |
| P-005 drizzle | 已关闭（v2 R10） | 确定全程 D1 原生查询层 + 原生 SQL 迁移，不引入 drizzle |
| `.output` / `.wrangler` / `.nuxt` / `.env*` | gitignore | 不入库 |

## 本地验证命令

```bash
npm run build                   # 生产构建（cloudflare_module）
npx wrangler deploy --dry-run   # 只校验配置与打包，不部署
npm run preview                 # 用 Workers 运行时本地跑构建产物（wrangler dev，默认 8787）
```