# 部署密钥与资源清单（SECRETS）

> 文档版本：v2.0（v10 已上线：Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`；阶段 1–10 框架层加固仅本地完成、未部署，无新增 Secret，Worker Secrets 维持 SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / SUPABASE_BUCKET / RESEND_API_KEY 四项；Supabase 配置保持原状，详见 §15）

> 本文件只列**名称、用途与获取位置**；API Token / Account ID 的具体值一律不写入本文件（阶段 20 部署时仅经进程环境变量临时使用，未落盘）。
> 不要把任何真实密钥写进本文件或 `.env` 提交到仓库；真实值放 Cloudflare 控制台（Secrets / Variables）或本地未入库的环境变量。`database_id` 不是密钥，阶段 20 已回填到 `wrangler.toml`。
>
> 阶段 20（2026-12-20）已用真实账号部署：站点 https://luminae.dpdns.org ，Worker `zelm-postgraduate-study-room`，D1 `zelm-study-room`。

## 1. 必需项（部署到 Workers 前必须提供）

| 名称 | 类型 | 用途 | 获取位置 | 当前值 |
| --- | --- | --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | Secret（本地 / CI 环境变量） | `wrangler deploy`、`wrangler d1 ... --remote` 非交互鉴权；需 Workers Scripts:Edit、D1:Edit、Account:Read 权限 | Cloudflare 控制台 → My Profile → API Tokens → Create Token（Edit Cloudflare Workers 模板，或自定义） | 已配置（阶段 20，值不入库） |
| `CLOUDFLARE_ACCOUNT_ID` | 环境变量 | 指定目标账号（多账号或 CI 时） | 控制台 Workers & Pages 右侧 Account ID，或 `wrangler whoami` | 已配置（阶段 20，值不入库） |
| D1 `database_id` | `wrangler.toml` 字段 `database_id` | 让 Worker 的 `DB` 绑定指向真实 D1 数据库 | `wrangler d1 create zelm-study-room` 输出，或控制台 D1 → 数据库 → Settings → Database ID | `9cc127cb-8c75-4b6d-9d03-429ca0f80daa`（已回填，阶段 20；已入库到 `wrangler.toml`） |

可选：`CLOUDFLARE_API_TOKEN` 也可以省略，改用 `npx wrangler login` 的 OAuth 登录态（本地浏览器交互）。

## 2. GitHub → Workers 自动构建所需

| 名称 | 类型 | 用途 | 获取位置 | 当前值 |
| --- | --- | --- | --- | --- |
| GitHub 仓库 | 外部资源 | 连接 Cloudflare Workers Builds 的源码仓库（分支 `main`） | GitHub 新建仓库并 push 本仓库 | 未创建 |
| Cloudflare Workers Builds GitHub 连接 | 控制台授权 | 允许 Cloudflare 读取仓库并触发构建 | Cloudflare 控制台 → Workers & Pages → Import a repository → 安装 GitHub App | 未授权 |
| `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID`（仅自建 CI 需要） | GitHub Actions Secrets | 如果不用 Workers Builds 而在 GitHub Actions 里跑 `wrangler deploy` | GitHub 仓库 → Settings → Secrets and variables → Actions | 留空 |

## 2.1 邮件服务（v3 V4 引入，v7 起不再需要：改邮箱已改人机验证）

| 名称 | 类型 | 用途 | 获取位置 | 当前值 |
| --- | --- | --- | --- | --- |
| `RESEND_API_KEY` | Secret（Cloudflare Workers Secrets 或本地环境变量） | 调 Resend `POST https://api.resend.com/emails` 发送邮箱验证码 | Resend 控制台 → API Keys → Create API Key | v7 起无调用方（Worker 里仍存有该 Secret，可保留或删除；`POST /api/me/email-code` 已删除；历史备注：v3 未配置时 `POST /api/me/email-code` 返回 503「邮件服务尚未配置，请联系站长」） |
| `RESEND_FROM_EMAIL` | 变量 / Secret | 发件人地址（需为 Resend 已验证域名下的地址，如 `noreply@yourdomain`） | Resend 控制台 → Domains（先验证域名） | 未配置（v7 起不需要） |

- v7 起上述两项不再被任何代码读取；`server/utils/resend.ts` 保留但无调用方；更换邮箱改走 `GET /api/captcha` + `POST /api/me/email`（见 §2.3）。

## 2.2 附件存储（v6：Supabase Storage）

| 名称 | 类型 | 用途 | 获取位置 | 当前值 |
| --- | --- | --- | --- | --- |
| `SUPABASE_URL` | 变量 / Secret | Supabase 项目地址，用于拼 `/storage/v1/object/{bucket}/{path}` 与公共读 URL | Supabase 控制台 → Project Settings → API → Project URL | 已配置（Worker Secret，值不入库） |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret（Cloudflare Workers Secrets 或本地环境变量） | 服务端直传 / 删除对象（Authorization: Bearer + apikey），只放 Worker 运行时，绝不下发浏览器 | Supabase 控制台 → Project Settings → API → service_role（Reveal；新版「Secret keys」sb_secret_… 等价） | 已配置（v6，Worker Secret，线上实测通过；值不入库） |
| `SUPABASE_BUCKET` | 变量 | 存储桶名；不给则用代码缺省 `zelm-attachments` | 手动创建 bucket 时自定 | `zelm-attachments`（公开读 bucket 已创建，值不入库） |

- 可选 `SUPABASE_API_URL` 覆盖存储 API 基址（本地 mock），默认 `{SUPABASE_URL}/storage/v1`。
- 读取顺序：`event.context.cloudflare.env` 优先，`process.env` 兜底；不写入仓库、日志或响应；真实值用 `npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY`（以及 `SUPABASE_URL`）注入。
- bucket 创建步骤：Supabase 控制台 → Storage → New bucket → 名称 `zelm-attachments` → 勾选 Public bucket（图片缩略图直接走公开读 URL）→ 保存；不建 RLS 策略（服务端只用 service_role）。
- 未配置时：`POST /api/attachments` 与 `DELETE /api/attachments/:id` 返回 503「存储服务尚未配置，请联系站长」，其余功能不受影响；前端选择头像 / 附件上传会提示该错误。
- v6 部署后已按上述步骤配置三项并线上实测：`POST /api/attachments` 200 → 公共 URL 200（image/png）→ `DELETE /api/attachments/:id` 200；**注意**：Supabase 新版控制台的「Secret keys」`sb_secret_…` 与 service_role 等价，可直接作为 `SUPABASE_SERVICE_ROLE_KEY`；`SUPABASE_URL` 只填到 `https://<ref>.supabase.co`（不要带 `/rest/v1/`）。

## 3. 运行时可选项（非敏感）

| 名称 | 位置 | 用途 | 当前值 |
| --- | --- | --- | --- |
| `SITE_ENV` | `wrangler.toml` `[vars]` | 标识生产环境（仅占位，代码未依赖） | `production` |

运行期代码依赖 D1 绑定 `DB`、静态资源绑定 `ASSETS`（均在 `wrangler.toml` 声明，不入库任何密钥），以及 v6 附件存储 `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET`（线上已配置并实测；未配置时上传/删除附件 503，不影响其它功能）；v3 V4 的邮件配置 `RESEND_API_KEY` / `RESEND_FROM_EMAIL` 自 v7 起不再需要，无任何代码读取（v7 人机验证与 v8 起删除的改邮箱接口均已移除）。

## 3.1 站长账号（初始密码部署时注入，上线后必须改密）

- `seeds/seed.sql` 创建初始站长 `admin@example.com`（昵称 `Zelm`，`role=owner`、`status=active`）；初始密码由部署时进程环境变量 `OWNER_INITIAL_PASSWORD` 注入，仅 PBKDF2 哈希与盐写入 seed，明文不落盘、不回显、不进文档与记忆。
- **必须改密**：改密码入口已随 v3 上线（`POST /api/me/password`，登录后 `/settings` → 账号安全 → 修改密码，成功后吊销全部会话并弹出登录弹窗（v5 起为 `AuthDialog` 登录态，提示「密码已修改，请重新登录」））。上线后用该入口改掉初始密码。
- 测试用户 `user1@example.com` / `user2@example.com` / `user3@example.com`（密码均 `TestPass123!`）同样是占位演示账号；v5 seed 起三人都与站长 `Zelm` 互为好友（`friendships` 含 (1,2)(1,3)(1,4)），新注册用户自动与站长建好友。

## 4. 密钥存放规则

- 本地：`npx wrangler login` 凭据由 wrangler 保存于用户目录，不入库；CI 用环境变量注入。
- 云端：`npx wrangler secret put <NAME>` 或控制台 Worker → Settings → Variables and Secrets（Secret 类型）。
- 仓库：`.env` / `.env.*` 已 gitignore（保留 `.env.example` 例外），不要把真实值写进 `wrangler.toml` 或任何被跟踪文件。

## 5. 当前未申请 / 未创建的资源

- [x] Cloudflare 账号（阶段 20）
- [x] D1 数据库 `zelm-study-room`（真实 database_id `9cc127cb-8c75-4b6d-9d03-429ca0f80daa`，阶段 20；账户内原有 `auth-db` 未触碰）
- [x] API Token 或 OAuth 登录（阶段 20 仅经进程环境变量临时使用）
- [ ] GitHub 仓库与 Workers Builds 连接（未创建；当前为本地 `npm run deploy` 部署）
- [x] 自定义域 `https://luminae.dpdns.org`（阶段 20 已上线）
- [ ] Supabase 项目 + 公开 bucket `zelm-attachments`（v6 可选；未创建，上传接口保持 503）

## 6. 阶段 20 部署摘要（无密钥）

- Worker：`zelm-postgraduate-study-room`；Version ID `35dc01d4-13c2-46e5-bba3-d7dc9798173c`；默认地址 `https://zelm-postgraduate-study-room.yz050930.workers.dev`；自定义域 `https://luminae.dpdns.org`。
- D1：`zelm-study-room`（`9cc127cb-8c75-4b6d-9d03-429ca0f80daa`，APAC）；远程迁移 0000/0001 已应用，种子已灌入（site_config 11 / checkin_items 3 / diaries 5 / checkins 13 / resources 5 / works 4）。
- 绑定：`DB`（D1）、`ASSETS`（`.output/public`）、`SITE_ENV=production`（`[vars]`）；`[observability]` 开启。

## 7. 2026-12-22 部署轮摘要（v2 收口版覆盖上线，无密钥）

- Worker：`zelm-postgraduate-study-room`；Version ID `6fa07333-049d-4e7f-b01f-94e449c962e1`（回滚点 `35dc01d4-13c2-46e5-bba3-d7dc9798173c`）；自定义域 `https://luminae.dpdns.org`；默认地址 `https://zelm-postgraduate-study-room.yz050930.workers.dev`。
- D1：`zelm-study-room`（`9cc127cb-8c75-4b6d-9d03-429ca0f80daa`）；远程补应用迁移 0002–0005；灌入 v2 终态 seed（47 queries / 344 rows written；site.title 研友自习室、announcements 2、users 4、posts 3、badges 9）。
- 令牌：仅经进程环境变量 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` 注入，未写入本文件 / 仓库 / 日志；值保持占位。
- 上线后必做：修改 `admin@example.com` 初始密码（部署时环境变量注入的值），清理演示账号与线上 E2E 测试数据。
## 8. 2026-12-23 部署摘要（v3 收口版覆盖上线，无密钥）

- Worker：`zelm-postgraduate-study-room`；Version ID `87a18f81-d98d-458f-95d7-489b0c0f2ac0`（回滚点 `6fa07333-049d-4e7f-b01f-94e449c962e1`，更早 `35dc01d4-13c2-46e5-bba3-d7dc9798173c`）；自定义域 `https://luminae.dpdns.org`；默认地址 `https://zelm-postgraduate-study-room.yz050930.workers.dev`。
- D1：`zelm-study-room`（`9cc127cb-8c75-4b6d-9d03-429ca0f80daa`）；远程补应用迁移 0006–0008（三表归属与 is_public / rate_limits / email_verify_codes，共 27 表）；灌入 v3 终态 seed（rows_written 434；site.title = Zelm Postgraduate Room、nav.items 6 项、users 4、posts 3、diaries 5、resources 5、works 4、announcements 2、badges 9）。`auth-db` 未触碰。
- 线上配置：未新增任何 Secret / 变量；`RESEND_API_KEY` / `RESEND_FROM_EMAIL` 仍未配置，`POST /api/me/email-code` 返回 503（改邮箱入口在设置页可见，发码按钮提示邮件服务未配置）。
- 令牌：仅经进程环境变量 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` 注入，未写入本文件 / 仓库 / 日志；临时文件已删除，值保持占位。
- 上线后必做：① 站长登录 `/settings` 修改密码（初始密码为部署时环境变量注入的值）；② 按需清理 `user1/2/3@example.com` 演示账号与示例数据；③ 到 Resend 验证域名后执行 `npx wrangler secret put RESEND_API_KEY` 并设置 `RESEND_FROM_EMAIL`（否则改邮箱不可用）。

## 9. 2026-12-24 部署摘要（v4 收口版覆盖上线，无令牌落盘）

- Worker：`zelm-postgraduate-study-room`；Version ID `9e94d060-b69b-4888-8f80-83a4d583b09f`（回滚点 `87a18f81-d98d-458f-95d7-489b0c0f2ac0`，更早 `6fa07333-049d-4e7f-b01f-94e449c962e1`）；自定义域 `https://luminae.dpdns.org`。
- D1：`zelm-study-room`（`9cc127cb-8c75-4b6d-9d03-429ca0f80daa`）；部署前备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v4/zelm-study-room-before-v4.sql`（37519 字节 / 435 行 / 132 INSERT）；远程补应用 `0009_v4_resource_subjects.sql`（9 commands），灌入 v4 seed（rows_written 347，num_tables 27）：users 4、diaries/resources/works 0、announcements active 0、friendships 5、friend_requests 2、messages 4、site_config 10、nav.items 7 项含 tools、home.countdown.date 2027-12-18、owner 昵称 Zelm。
- 新增部署期环境变量：`OWNER_INITIAL_PASSWORD`（仅部署时进程环境变量，用于生成站长初始密码 PBKDF2 哈希写入 `seeds/seed.sql`；明文不落盘、不入库、不写入文档与记忆；使用后该值即失效，站长须上线后改密）。
- 线上配置：未新增任何 Worker Secret；`RESEND_API_KEY` / `RESEND_FROM_EMAIL` 仍未配置，`POST /api/me/email-code` 返回 503。
- 令牌：仅经进程环境变量 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` 注入，未写入文件 / 仓库 / 日志；值保持占位。
- 上线后必做：① 站长 `admin@example.com`（Zelm）用初始密码登录后在 `/settings` 修改密码；② 按需清理 `user1/2/3@example.com` 演示账号；③ 需要改邮箱功能时配置 Resend 两项 Secret。

## 10. 2026-12-24 部署摘要（v5 统一覆盖部署，无令牌落盘）

- Worker：`zelm-postgraduate-study-room`；Version ID `7a8acb3c-2273-4676-abaa-d356428c42f6`（2026-12-24T11:42:38Z）；回滚点 `9e94d060-b69b-4888-8f80-83a4d583b09f`（v4 线上，2026-12-24T10:17:55Z），更早 `87a18f81-d98d-458f-95d7-489b0c0f2ac0`（v3）/ `6fa07333-049d-4e7f-b01f-94e449c962e1`；自定义域 `https://luminae.dpdns.org` 不变。
- D1：`zelm-study-room`（`9cc127cb-8c75-4b6d-9d03-429ca0f80daa`）；部署前备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v5/zelm-study-room-before-v5.sql`（34793 字节 / 427 行 / 123 INSERT，含 resources 与 users 快照）；`migrations list --remote` → No migrations to apply（0000–0009 已在，无新增迁移）；远程灌入 v5 seed 并两次复位清理线上冒烟测试用户：users 4（id1 Zelm admin@example.com、阿柚、小满、南栀）、sessions 0、rate_limits 0、email_verify_codes 0、friendships 5、posts 3、diaries/resources/works 0、checkins/time_capsules/tree_holes 0、announcements active 0、site_config 10 键。`auth-db` 未触碰。
- 新功能口径：时光胶囊 / 情绪树洞页面、API、组件、导航入口全删（表保留、无迁移，`/time-capsules` `/tree-holes` 404）；`/login` `/register` 404，全站登录 / 注册弹窗 `AuthDialog`；首页单屏（删「敬请期待」）；`/study-room/life` 直接是书 + 删每日打卡；发帖分区 `学习 / 娱乐 / 生活 / 交流`；聊天页昵称搜索加好友 `GET /api/users/search`（30/min/uid）；`/tools` 窗格 6 卡 + 6 个独立页（`composables/useToolStore.ts`）。
- 部署期环境变量：`OWNER_INITIAL_PASSWORD` 仅经进程环境变量用于生成站长初始密码 PBKDF2 哈希写入 seed（明文不落盘、不入库、不写入文档与记忆；使用后即失效，站长须上线后改密）；`CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` 只经进程环境变量，绝不回显、不落盘、不写进文档与仓库；临时脚本目录 `v5tmp`（含令牌临时文件）已删除，全仓 `grep cfat_` 0 命中。
- 线上配置：未新增任何 Worker Secret / 变量；`RESEND_API_KEY` / `RESEND_FROM_EMAIL` 仍未配置，`POST /api/me/email-code` 返回 503「邮件服务尚未配置」，其余功能不受影响。
- 上线后必做：① 站长 `admin@example.com`（Zelm）用初始密码登录后在 `/settings` →「账号安全 → 修改密码」换成常用密码（会吊销全部会话，需重登）；② 按需清理 `user1/2/3@example.com` 演示账号与示例帖子；③ 在聊天页搜索框试加好友、公共空间发一条「学习」或「娱乐」分类帖子、生活记录页点书写日记走一遍流程；④ 需要改邮箱时在 Workers 配置 `RESEND_API_KEY` + `RESEND_FROM_EMAIL`（已验证发信域名），不配则保持 503。

## 11. 2026-12-25 部署摘要（v6 统一覆盖部署，无令牌落盘）

- Worker：`zelm-postgraduate-study-room`；Version ID `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`（首次部署 bc752f4f 后文案修正重建二次 deploy）；回滚点 `7a8acb3c-2273-4676-abaa-d356428c42f6`（v5 线上），更早 `9e94d060-b69b-4888-8f80-83a4d583b09f`（v4）/ `87a18f81-d98d-458f-95d7-489b0c0f2ac0`（v3）；自定义域 `https://luminae.dpdns.org` 不变。
- D1：`zelm-study-room`（`9cc127cb-8c75-4b6d-9d03-429ca0f80daa`）；部署前备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v6/zelm-study-room-before-v6.sql`（30321 字节 / 399 行 / 95 INSERT）；远程补应用 `0010_v6.sql`（8 commands：`posts.pinned` + `idx_posts_pinned_created`、`attachments`、`tool_shortcuts`）；远程灌入 v6 seed（u=4、d=0、r=0、w=0、p=3、att=0、sc=0、fr=5、s=0，pinned=0，announcements active=0，nav.items 7 项）。`auth-db` 未触碰。
- 新功能口径：头部去「更多」下拉 / 全屏 / 浅薄荷主题（登录后菜单含通知 / 我的 / 设置 / 管理后台(owner|admin)）；首页双 CTA（已登录 → `/study-room/life`，未登录弹 `AuthDialog`）；生活记录唯一一本书、无「写一篇」字样；公共空间去版块分类，改 4 tab（最新 / 最热 / 公开内容 / 我的）+ 真页码分页 + 站长置顶（`POST /api/posts/:id/pin`）；弹窗居中；v6 附件上传（`POST /api/attachments` / `DELETE /api/attachments/:id`，5MB、15 种 MIME、魔数校验，图片前端压到 400KB）；工具页「站长推荐」快捷网页（`GET/POST /api/tool-shortcuts`、`PUT/DELETE /api/tool-shortcuts/:id`，写操作仅 owner）。
- 部署期环境变量 / 令牌：`CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` 仅经进程内存注入（本次由上下文会话日志中本地解压取得，未回显、未落盘）；`OWNER_INITIAL_PASSWORD` 未注入（站长密码沿用 v4 注入值的哈希，未改）；临时目录 `v6tmp` / `v6-build.log` 已删；全仓 `grep cfat_|SUPABASE_SERVICE_ROLE_KEY=ey` 0 命中。
- 线上配置：未新增任何 Worker Secret / 变量；`RESEND_API_KEY` / `RESEND_FROM_EMAIL` 仍未配置（改邮箱 503）；`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET` 仍未配置，`POST /api/attachments` 返回 503「存储服务尚未配置，请联系站长」，其余功能不受影响。
- 线上复验：200 路由 / 404 路由 / 断言 / 权限矩阵均通过（匿名 401、普通用户置顶与快捷网页写 403、注册自动与站长好友后已重灌 seed 复位）；详见 DECISIONS D-044 与 ACCEPTANCE §0。
- 上线后必做：① 需要附件 / 头像上传时在 Supabase 建公开 bucket `zelm-attachments` 并在 Workers 配 `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`（+ 可选 `SUPABASE_BUCKET`）；② 需要改邮箱时配置 Resend 两项；③ 站长按需在 `/settings` 改密、清理 `user1/2/3@example.com` 演示账号与示例帖子。
## 12. 2026-12-25 部署摘要（v8，无令牌落盘）

- Worker：`zelm-postgraduate-study-room`；Version ID `3e7a7fab-c725-407c-94fc-2592b3e47842`；回滚点 v7 `4ab20e10-eac7-4a00-9493-a54a6976ec72`。
- D1：`zelm-study-room`（`9cc127cb-8c75-4b6d-9d03-429ca0f80daa`）；部署前备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v8/zelm-study-room-before-v8.sql`（35183 字节 / 453 行 / 118 INSERT）；apply `0012_v8_nickname_unique.sql`（2 commands），未重灌 seed。
- 口径变化：登录/注册改昵称（注册需两次密码一致）；`POST /api/me/email`、`GET /api/captcha` 已删除；`RESEND_API_KEY` 仍在 Worker Secrets 但无调用方，可在控制台删除。
- 令牌：`CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` 仅经进程内存注入（临时文件 `C:/Users/17632.YU-7/.dsh/v8tok.txt` 等验证后删除）。

## 13. 2026-12-25 部署摘要（v10，无令牌落盘）

- Worker：`zelm-postgraduate-study-room`；Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`；回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`。
- D1：`zelm-study-room`（`9cc127cb-8c75-4b6d-9d03-429ca0f80daa`）；部署前备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v10/zelm-study-room-before-v10.sql`（42477 字节 / 149 INSERT）；apply `0014_v10_weather.sql`（9 commands），未重灌 seed；远程 `site_config` `moods` 行 UPDATE 为 `weather`。
- 无新增 Secret；`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET` / `RESEND_API_KEY` 维持（`RESEND_API_KEY` 无调用方）。
- 令牌：`CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` 仅经进程内存注入，由会话日志本地解压读取（未回显）；临时目录 `v10tmp` 与 `v10tok.tmp` 验证后删除。

## 14. Cookie 与本地存储（m14200 阶段 E，框架层加固，未部署）

### 14.1 全站 Cookie 清单（源码扫描 setCookie / getCookie / deleteCookie / document.cookie）

| 名称 | 写入位置 | 用途 | Path | Domain | HttpOnly | Secure | SameSite | Max-Age | 是否必要 | 是否含个人信息 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `zelm_session` | `server/utils/auth.ts`（createSession / clearSessionCookie） | 登录会话令牌（32 字节随机数，库中只存 SHA-256 哈希） | `/` | 无（宿主域） | 是 | 生产 HTTPS 下是；本地 http://127.0.0.1 下否 | `Lax` | `SESSION_MAX_AGE` = 60×60×24×30 = 2592000 秒（30 天，与 sessions 表 TTL 一致）；清除时 Max-Age=0 | 是（维持登录） | 否（仅随机令牌，不含邮箱/昵称等个人信息） |

- 读取点：`server/middleware/auth.ts`、`server/utils/auth.ts`（getCookie）、`server/api/auth/logout.post.ts`（退出时删除 Cookie 并删除 sessions 行）。
- 无 `document.cookie`、无 `useCookie`、无第三方追踪 / 广告 Cookie；工具偏好存 localStorage（`composables/useToolStore.ts`，键前缀 `dsh_tools:{userId|guest}:{tool}`）。
- Cookie 告知条使用 localStorage 键 `dsh_cookie_notice_v1='accepted'`，不写 Cookie。

### 14.2 Secure 判定（isHttps）

`server/utils/auth.ts` 的 `isHttps(event)`：优先 `x-forwarded-proto` 首段（Cloudflare 生产为 `https`；逗号列表取首段），再 `cf-visitor` JSON 的 `scheme`，最后回落 h3 `getRequestProtocol`。生产 HTTPS 请求必然带 `Secure`；本地 `http://127.0.0.1` 开发不带 `Secure`，Cookie 可正常回传。

### 14.3 __Host- 前缀评估（本轮不启用）

- 前提：`Secure` + `Path=/` + 无 `Domain` —— 当前 `zelm_session` 已满足。
- 结论：**本轮暂不启用**，保持 `zelm_session` 不变，避免线上已登录用户立即掉线。
- 后续启用条件与迁移方案：把常量改为 `__Host-zelm_session`；读取时兼容旧名；在响应里对旧名下发 `deleteCookie`（一次性清理）；客户端在 401 时弹登录框引导重新登录；全量切换完成后再移除旧名兼容。

## 15. 阶段 1–10 框架层加固（本地完成，未部署，无新增密钥）

- 阶段 1–10 全部为本地代码 / 测试 / 文档改动，**未执行 deploy、未改迁移、未改 seed、未触碰线上 D1 与 Worker Secrets**；线上仍为 v10（Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）。
- Worker Secrets 口径不变：`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET`（Supabase Storage 三项，v6 起已配置并线上实测）；`RESEND_API_KEY` 仍在但 v7 起无调用方（`server/utils/resend.ts` 阶段 5 已删除），可在控制台删除。
- 阶段 10 新增 `POST /api/me/delete`（账号注销）会调用 `cleanupContentAttachments` 删除 Supabase Storage 对象——需要 `SUPABASE_*` 三项；缺失时该接口仍返回 200，但附件对象删除失败仅记 warn 日志并保留 `attachments` 行（沿用阶段 8 行为）。`GET /api/me/export` 不访问外部服务。
- 阶段 10 起 `server/utils/captcha.ts` / `GET /api/captcha` / `POST /api/me/email` 已在 v8 删除；`human_checks` / `email_verify_codes` 表保留并标注为「已建表未启用」（见 docs/DATABASE.md）。
- 无新增环境变量、无新增 Secret、无部署期令牌使用；本文件不含任何令牌 / 密钥值。
