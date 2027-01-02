# Zelm Postgraduate Room · 数据库设计（DATABASE）

> 阶段：v10 + 阶段 1–10 框架层加固 + F4 迁移 0015（本地完成，未部署）
> 文档版本：v3.13（F4 迁移 0015：新增 `user_tools` / `reports` 两表，共 31 张表，0000–0015）
> 状态：线上已应用 0000–0014（29 张表）；本地已应用 0000–0015（31 张表，F4 迁移 0015 未部署）；线上仍为 v10（2026-12-25，Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）；v10 未重灌 seed（只更新 site_config weather 行，保留真实数据）；阶段 1–10 不改迁移、不改 seed、不新增表
> **v10 数据口径**：迁移 `0014_v10_weather.sql` 重建 `diaries` 表把列 `mood` 改名为 `weather`（默认 `sunny`，CHECK IN sunny/cloudy/overcast/rain/windy，旧值映射 happy→sunny、calm→cloudy、tired→overcast、low→rain、excited→sunny；重建四条索引）；表数仍 29；`site_config` 的 `moods` 行线上更名为 `weather`（晴 ☀️ / 多云 ⛅ / 阴 ☁️ / 小雨 🌧️ / 大风 💨）；`seeds/seed.sql` 同步改为 weather 配置，远程未重灌。
> **v9 数据口径**：迁移 `0013_v9_privacy.sql` 给 `users` 加 `show_profile` / `show_diaries` / `show_resources` / `show_works` 四列（INTEGER NOT NULL DEFAULT 1 CHECK IN (0,1)，5 commands）；表数仍 29；`seeds/seed.sql` 四行用户补 `avatar_url` 为 `/images/avatars/avatar-1..4.svg`；隐私口径 = 用户级开关 AND 原有每篇 is_public=1/published=1；`GET/POST /api/me/privacy`。
> **v8 数据口径**：迁移 `0012_v8_nickname_unique.sql` 仅新增 `CREATE UNIQUE INDEX idx_users_nickname ON users (nickname)`，不改表数（29 张）；`users.email` 保留，注册时写占位 `u-<uuid>@placeholder.local`；`human_checks` / `email_verify_codes` 两表保留（已无接口调用）。
> **v7 数据口径**：迁移 `0011_v7_email_captcha.sql` 新增 `human_checks`（人机验证挑战：id TEXT PK / code_hash SHA-256 / expires_at / consumed_at / attempts，10 分钟有效、最多 5 次尝试、一次性消费）；`seeds/seed.sql` 的 DELETE 增 `human_checks`；`email_verify_codes` 表保留但不再使用。
> **v6 数据口径**：迁移 `0010_v6.sql`（8 commands）新增 `attachments`（附件元数据，二进制存 Supabase Storage 不入 D1）、`tool_shortcuts`（站长推荐快捷网页），`posts` 加 `pinned` 列与 `idx_posts_pinned_created`；`posts.tags` 示例改空数组（去分区）；seed 的 DELETE 增 `tool_shortcuts` / `attachments`。
> **v5 数据口径（历史）**：`checkins`、`checkin_items`、`time_capsules`、`tree_holes` 四表保留不删、不加迁移、无 seed 样例（D-043）；`friendships` seed 5 行含 (1,2)(1,3)(1,4)(2,3)(2,4)；新注册自动 `INSERT OR IGNORE INTO friendships (user_a_id, user_b_id, created_at) VALUES (1, newId, now)`；`posts.tags` 示例改为学习/娱乐/生活/交流分类；`badges` seed 5 条、`user_badges` 3 行。
> 相关文档：[PROJECT_BRIEF](./PROJECT_BRIEF.md) · [IA](./IA.md) · [DESIGN_SYSTEM](./DESIGN_SYSTEM.md) · [DECISIONS](./DECISIONS.md) · [PROGRESS](./PROGRESS.md)

## 1. 设计约定（沿用 v1，全部表遵守）

1. **引擎**：Cloudflare D1（SQLite）。所有表建在同一个库 `zelm-study-room`，不引入第二数据库。
2. **命名**：表名小写复数 snake_case；字段 snake_case；主键 `id INTEGER PRIMARY KEY AUTOINCREMENT`；外键 `<entity>_id INTEGER`。
3. **时间**：TEXT，UTC，默认 `CURRENT_TIMESTAMP`；展示层转 `Asia/Shanghai`。日期型字段用 `YYYY-MM-DD` TEXT（如 `open_at` 需要时刻则用 `TEXT` 存 ISO 时间 `YYYY-MM-DD HH:MM:SS`）。
4. **布尔**：INTEGER 0/1 + CHECK。
5. **枚举**：TEXT + CHECK 约束（SQLite 无 ENUM）。
6. **JSON**：TEXT 存 JSON 数组/对象（如 `tags`），查询只用存在性判断，不做 JSON 索引。
7. **外键**：`PRAGMA foreign_keys = ON`（D1 默认开启）；删除用 `ON DELETE CASCADE`（内容子表）或软删（帖子/评论/用户）。D1 不支持 `ALTER TABLE` 加约束，改表需重建。
8. **迁移**：原生 SQL，`migrations/NNNN_*.sql` 顺序执行（`npm run db:migrate:local|remote`），每个文件幂等（`CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`）。全程原生 SQL，不引入 drizzle（P-005 于 v2 R10 正式关闭）。
9. **只读内容站策略（v3 V2 起调整，D-037）**：`site_config`/`checkin_items`/`checkins` 仍只通过只读 GET API 对外；`diaries`/`resources`/`works` 改为每人独立空间，读接口按 `viewerId` 在 SQL 层裁剪可见性（访客/看他人：`published = 1 AND is_public = 1`；作者本人：全部），并新增三套作者写 API（POST/PUT/DELETE，`requireUser` + 属主校验，管理员不越权）。
10. **密码与令牌**：绝不存明文；密码存 PBKDF2-SHA256 派生值 + salt + iterations；会话令牌存 SHA-256 哈希，原文只在 HttpOnly cookie。
11. **SQL 注入防线**：所有动态值走 `.bind()` / `db.prepare(...).bind(...)` 参数绑定；列名/排序方向用白名单映射。

## 2. 表清单总览（29 张 = 既有 6 + 新增 23；v2 基线 24 + v3 V3 rate_limits + v3 V4 email_verify_codes；v4 迁移 0009 重建 resources 不增表；v6 迁移 0010 增 attachments、tool_shortcuts；v7 迁移 0011 增 human_checks）

| # | 表 | 域 | 状态 | 说明 |
| --- | --- | --- | --- | --- |
| 1 | `site_config` | 配置 | 既有 | 键值配置（含 `home.hero.*`、`nav.items`、`community.rules`） |
| 2 | `checkin_items` | 内容 | 既有 · 已建表未启用 | 打卡项（阶段 10 标注，见文末 §六张遗留表） |
| 3 | `diaries` | 内容 | 既有 | 日记 |
| 4 | `checkins` | 内容 | 既有 · 已建表未启用 | 打卡记录（阶段 10 标注） |
| 5 | `resources` | 内容 | 既有 | 资料 |
| 6 | `works` | 内容 | 既有 | 作品 |
| 7 | `users` | 认证 | 新增 | 用户（角色/密码哈希/状态/资料） |
| 8 | `sessions` | 认证 | 新增 | 会话（cookie 令牌哈希） |
| 9 | `posts` | 社区 | 新增 | 帖子 |
| 10 | `comments` | 社区 | 新增 | 评论（可挂在帖子或树洞） |
| 11 | `post_likes` | 社区 | 新增 | 点赞 |
| 12 | `post_favorites` | 社区 | 新增 | 收藏 |
| 13 | `friendships` | 社交 | 新增 | 好友关系（双向，存一对） |
| 14 | `friend_requests` | 社交 | 新增 | 好友申请 |
| 15 | `conversations` | 私信 | 新增 | 会话（两人一对） |
| 16 | `conversation_members` | 私信 | 新增 | 会话成员（支持未来群聊） |
| 17 | `messages` | 私信 | 新增 | 消息（异步轮询） |
| 18 | `notifications` | 通知 | 新增 | 站内通知 |
| 19 | `time_capsules` | 彩蛋 | 新增 · 已建表未启用 | 时光胶囊（阶段 10 标注） |
| 20 | `tree_holes` | 彩蛋 | 新增 · 已建表未启用 | 情绪树洞（阶段 10 标注） |
| 21 | `badges` | 勋章 | 新增 | 勋章定义 |
| 22 | `user_badges` | 勋章 | 新增 | 用户获得勋章 |
| 23 | `banned_users` | 管理 | 新增 | 黑名单/封禁（双向：我拉黑的人 + 站点封禁） |
| 24 | `announcements` | 管理 | 新增 | 公告 |
| 25 | `rate_limits` | 安全 | 新增（v3 V3） | 写接口限流计数（固定窗口，key + count + window_start） |
| 26 | `email_verify_codes` | 安全 | 新增（v3 V4） · 已建表未启用 | 改邮箱验证码（邮箱 + code_hash + expires_at + consumed_at + attempts）；v7 起人机验证替代 |
| 27 | `attachments` | 附件 | 新增（v6，0010） | 附件元数据（owner_id / kind / mime / size_bytes / storage_path / original_name；二进制存 Supabase Storage） |
| 28 | `tool_shortcuts` | 工具 | 新增（v6，0010） | 站长推荐快捷网页（title / url / sort_order / created_by） |
| 29 | `human_checks` | 安全 | 新增（v7，0011） · 已建表未启用 | 改邮箱人机验证挑战（id TEXT PK / code_hash / expires_at / consumed_at / attempts；不存明文码） |

**数量说明**：任务书要求「约 18 表，按需增删并说明」。最终 24 张 = 6 既有 + 18 新增。新增 18 张中，`conversation_members` 是为未来群聊预留的冗余拆分（两人私信也写两行成员），若只做一对一可省为 conversations 两列，但保留后 `messages` 查询「我参与的会话」统一且不锁死扩展；其余 17 张对应各自功能域，无冗余。

## 3. 既有 6 表（原样保留，仅补说明）

### 3.1 site_config
`config_key TEXT PRIMARY KEY`、`config_value TEXT NOT NULL`、`value_type TEXT CHECK IN ('text','number','json','boolean') DEFAULT 'text'`、`note TEXT`、`updated_at TEXT DEFAULT CURRENT_TIMESTAMP`。
v2 新增键：`nav.items`（json 数组，元素 `{key,label}`）、`home.hero.*`（沿用 slogans/title/subtitle/note）、`community.recommend.rule`（text）。

### 3.2 checkin_items
`id`、`name TEXT NOT NULL UNIQUE`、`sort_order INTEGER DEFAULT 0`、`created_at`。

### 3.3 diaries
`id`、`title TEXT NOT NULL`、`date TEXT NOT NULL`、`content TEXT NOT NULL`、`weather TEXT NOT NULL DEFAULT 'sunny' CHECK IN ('sunny','cloudy','overcast','rain','windy')`（v10 0014 改名，旧值映射 happy→sunny / calm→cloudy / tired→overcast / low→rain / excited→sunny）、`slug TEXT NOT NULL UNIQUE`、`published INTEGER NOT NULL DEFAULT 0 CHECK IN (0,1)`、`created_at`。
v3 V2（0006）：`user_id INTEGER REFERENCES users(id) ON DELETE CASCADE`（归属作者；SQLite `ALTER TABLE ADD COLUMN` 不支持带非空默认值 + REFERENCES，故列可空、由查询层/API 强制非空，历史行已回填 `user_id = 1`）、`is_public INTEGER NOT NULL DEFAULT 0`（0/1 由查询层与 API 校验，不重建表）。
索引：`idx_diaries_published_date (published, date DESC)`、`idx_diaries_slug (slug)`、`idx_diaries_owner (user_id)`、`idx_diaries_public (published, is_public)`。
可见性：访客/他人 `published = 1 AND is_public = 1`；作者本人全部（含草稿 `published = 0`、私有 `is_public = 0`）；越权详情 404。

### 3.4 checkins
`id`、`date TEXT NOT NULL`、`item_id INTEGER NOT NULL REFERENCES checkin_items(id)`、`duration INTEGER NOT NULL DEFAULT 0 CHECK (duration >= 0)`、`note TEXT`、`created_at`、`UNIQUE(date, item_id)`。

### 3.5 resources
v3 结构：`id`、`subject TEXT NOT NULL CHECK IN ('stats','cs408')`、`title`、`tags TEXT DEFAULT '[]'`、`url`、`published INTEGER CHECK IN (0,1) DEFAULT 0`、`created_at`；v3 V2（0006）加 `user_id`（可空 + 回填 1）、`is_public`。
**v4（迁移 0009）重建表**（SQLite 不能改 CHECK，故建 `resources_v4` 迁数据后 RENAME）：
`id INTEGER PRIMARY KEY AUTOINCREMENT`、`subject TEXT NOT NULL CHECK (subject IN ('politics','english','math','major'))`、`title TEXT NOT NULL`、`tags TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags))`、`url TEXT NOT NULL`、`published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0,1))`、`created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP`、`user_id INTEGER REFERENCES users(id) ON DELETE CASCADE`、`is_public INTEGER NOT NULL DEFAULT 0`。
数据映射：`stats → math`、`cs408 → major`（其余值原样）；`COALESCE(user_id, 1)`。
索引（重建）：`idx_resources_subject (subject)`、`idx_resources_published (published)`、`idx_resources_owner (user_id)`、`idx_resources_public (published, is_public)`。可见性规则同 diaries。四科常量：`SUBJECT_CODES = ['politics','english','math','major']`（types/content.ts）。

### 3.6 works
`id`、`title`、`description`、`tags TEXT DEFAULT '[]'`、`cover TEXT DEFAULT ''`、`published INTEGER CHECK IN (0,1) DEFAULT 0`、`created_at`。
v3 V2（0006）：`user_id INTEGER REFERENCES users(id) ON DELETE CASCADE`、`is_public INTEGER NOT NULL DEFAULT 0`（同 diaries）。
索引：`idx_works_owner (user_id)`、`idx_works_public (published, is_public)`。可见性规则同 diaries。

## 4. 认证：users / sessions

### 4.1 users
| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | INTEGER | PK AUTOINCREMENT | |
| email | TEXT | NOT NULL UNIQUE | 登录名；登录时统一 trim + 小写 |
| password_hash | TEXT | NOT NULL | PBKDF2-SHA256 派生值，base64 |
| password_salt | TEXT | NOT NULL | 16 字节随机盐，base64 |
| password_iter | INTEGER | NOT NULL DEFAULT 100000 | PBKDF2 迭代次数（用 Web Crypto `crypto.subtle.deriveBits`，哈希 SHA-256，长度 256 bit） |
| nickname | TEXT | NOT NULL | 1–20 字符，展示名 |
| avatar_url | TEXT | DEFAULT '' | 外链 URL 或空（空则用昵称首字生成占位头像，不生成图片） |
| bio | TEXT | DEFAULT '' | 个人简介 ≤ 200 |
| signature | TEXT | DEFAULT '' | 个性签名 ≤ 60 |
| target_school | TEXT | DEFAULT '' | 目标院校 |
| target_major | TEXT | DEFAULT '' | 目标专业 |
| role | TEXT | NOT NULL DEFAULT 'user' CHECK IN ('owner','admin','user') | 站长 / 管理员 / 平台用户 |
| status | TEXT | NOT NULL DEFAULT 'active' CHECK IN ('active','banned','deleted') | 封禁/注销软状态 |
| created_at | TEXT | DEFAULT CURRENT_TIMESTAMP | |
| updated_at | TEXT | DEFAULT CURRENT_TIMESTAMP | |
| last_login_at | TEXT | NULL | |

**角色取值与权限**：`owner`=站长（唯一，全部权限 + 指定/撤销 admin + 不可被管理员封禁）；`admin`=管理员（用户管理不含改角色、内容审核、公告、勋章、树洞管理）；`user`=平台用户（发帖/评论/点赞/收藏/好友/私信/树洞/胶囊/打卡记录，不可访问 /admin）。访客=未登录，仅公开读。
**首个站长**：`seeds/seed.sql` 创建 1 个 owner（账号 `admin@example.com`、昵称 `Zelm`，`role='owner'`、`status='active'`；**初始密码由部署时进程环境变量 `OWNER_INITIAL_PASSWORD` 注入并哈希写入 seed，明文不落盘，上线后必须改密**；README / SECRETS 同步注明）。注册接口永远只写 `role='user'`，不信任前端传的 role。
索引：`idx_users_email (email)`（UNIQUE 已自带）、`idx_users_role (role)`、`idx_users_status (status)`。

### 4.2 sessions
| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | INTEGER | PK AUTOINCREMENT | |
| user_id | INTEGER | NOT NULL REFERENCES users(id) ON DELETE CASCADE | |
| token_hash | TEXT | NOT NULL UNIQUE | 令牌随机 32 字节 base64url 的 SHA-256 hex；原文只进 cookie |
| expires_at | TEXT | NOT NULL | 签发时 +30 天（UTC） |
| created_at | TEXT | DEFAULT CURRENT_TIMESTAMP | |
| last_seen_at | TEXT | DEFAULT CURRENT_TIMESTAMP | 活跃/在线人数统计（近 5 分钟） |
| ip | TEXT | DEFAULT '' | 登录 IP（审计） |
| user_agent | TEXT | DEFAULT '' | |

索引：`idx_sessions_user (user_id)`、`idx_sessions_expires (expires_at)`、`idx_sessions_last_seen (last_seen_at)`。

### 4.3 认证与会话方案（D-025，v3 V4 增补见 4.5）
1. **注册**：`POST /api/auth/register`（R2 落地）校验昵称/邮箱格式/密码强度（≥8、含字母数字）→ Web Crypto `crypto.getRandomValues` 16 字节随机盐 → `PBKDF2-SHA256, 100000, 256bit` → 插入 users（role 固定 user）→ 创建 session → `Set-Cookie`。
2. **登录**：`POST /api/auth/login` → 按 email 查用户 → 派生并用常量时间比较（自定义 `timingSafeEqual`）比对 → 创建 session → `Set-Cookie: zelm_session=<raw>; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`（`Secure` 依请求协议判定：`getRequestProtocol(event)==='https'` 时才加，本地 dev http 下不加以便端到端跑通；线上 HTTPS 必带）。失败统一「邮箱或密码不正确」；`status != 'active'` 返回 403「账号已被停用，如有疑问请联系管理员」。注册/登录限流本轮不做（R2 拍板：不引 `rate_limits` 表、不引 KV）。
3. **会话校验**：每个需要登录的请求读 cookie → SHA-256 → 查 sessions（`expires_at > now`）JOIN users（`status='active'`）→ 挂 `event.context.user`；顺手更新 `last_seen_at`（节流：每 60s 最多一次）。
4. **退出**：`POST /api/auth/logout` 删除当前 session 行并清 cookie。
5. **改密**：校验旧密码 → 更新哈希/盐 → 删除该用户其他 sessions。
6. **在线人数**：`SELECT COUNT(DISTINCT user_id) FROM sessions WHERE last_seen_at > datetime('now','-5 minutes')`，访客/无人时展示配置兜底值（`site_config['online.fallback']`）。
7. **路由守卫**：Nitro 中间件 `server/middleware/auth.ts` 解析并挂用户；页面侧 `useAuth()` composable（R3/R5）用 `useState` + `/api/auth/me`。服务端每个写 API 自行 `requireUser(event)` / `requireAdmin(event)`，不依赖前端隐藏。
8. **Cookie 属性**：`HttpOnly`、`SameSite=Lax`、生产 `Secure`、`Path=/`、`Max-Age=30d`；名称 `zelm_session`。前端 JS 不读取。
9. **R2 实现落点**：`server/utils/auth.ts`（PBKDF2/令牌/会话/守卫）、`server/middleware/auth.ts`（解析 cookie 挂 `event.context.user`）、`server/middleware/api-readonly.ts`（只读守卫精确白名单 `AUTH_WRITE_ROUTES`：`POST /api/auth/register|login|logout`）、`server/api/auth/{register,login,logout}.post.ts`、`server/api/auth/me.get.ts`；响应统一 `{ data: { user } }`（不含 password_hash / password_salt / password_iter）。

### 4.4 seed 密码哈希生成步骤

`seeds/seed.sql` 的 `password_hash` 用 Web Crypto PBKDF2-SHA256、100000 迭代、16 字节盐生成，`password_salt` 为盐的 base64、`password_hash` 为派生 256 bit 的 base64。
- 站长 `admin@example.com`（Zelm）：初始密码由部署时进程环境变量 `OWNER_INITIAL_PASSWORD` 注入，部署前用下方脚本生成 salt / hash 写回 seed（明文不落盘、不回显、不进文档与记忆）；上线后必须在 `/settings` 改密。
- 测试用户 `user1@example.com` / `user2@example.com` / `user3@example.com`（密码均 `TestPass123!`）：salt `Id078DYZjmb1onlRwu6Dkw==`，hash `GmazUYlLWwIfcTQC+Pln2zLqCvrZC/zzHrOejVxAWJ0=`

生成命令（Node 18+；密码只从环境变量读取，不写进命令与文件）：

```js
const salt = crypto.getRandomValues(new Uint8Array(16))
const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(process.env.OWNER_INITIAL_PASSWORD), 'PBKDF2', false, ['deriveBits'])
const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, key, 256)
console.log(Buffer.from(salt).toString('base64'), Buffer.from(bits).toString('base64'))
```

盐在库里按 base64 存、`verifyPassword` 解码后传给 `deriveBits`；`password_iter` 列每行可不同（默认 100000）。

### 4.5 账号安全流程（v3 V4 / D-039）

**改密码**（`POST /api/me/password`，`requireUser`，限流 5 次/15 分钟/账号）：
1. body `{ current_password, new_password }`；`verifyPassword` 校验旧密码（错 422「当前密码不正确」）。
2. `isValidPassword` 校验新密码（弱 422「密码至少 8 位，且同时包含字母与数字」）；新旧相同 422。
3. 生成新 salt 与 `hashPassword(new_password, salt, PBKDF2_ITERATIONS)` 更新 `users`。
4. `DELETE FROM sessions WHERE user_id = ?` 吊销全部会话（含当前设备）；`clearSessionCookie(event)`；返回 200。
5. 前端跳 `/login?notice=密码已修改，请重新登录`（replace），登录页读 `route.query.notice` 显示提示条。

**改邮箱**（v7 / D-045：人机验证图形验证码，不再发邮件；`GET /api/captcha` 30 次/分钟/IP；`POST /api/me/email` 10 次/15 分钟/账号）：
1. `GET /api/captcha`：`createCaptcha` 生成 4 位码（字母表 `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`），`code_hash = hashToken(code.toLowerCase())`（SHA-256 hex）存入 `human_checks`，`expires_at = now + 10 分钟`；插入前顺带删除过期超 1 天的旧行；返回 `{ data: { id, image, expiresInSeconds: 600 } }`，`image` 为 `data:image/svg+xml;base64,…`（132×44，噪声线 + 噪点 + 随机偏移/旋转）。
2. `POST /api/me/email`：`requireUser`；新邮箱格式 422、「新邮箱与当前邮箱相同」422；`verifyCaptcha(event, captcha_id, captcha_code)`（缺 id 422「请先完成人机验证」；非 4 位字母数字 422；无记录/已消费 422「人机验证已失效，请刷新后重试」；`attempts >= 5` 429「尝试次数过多，请刷新后重试」；过期 422「人机验证已过期，请刷新后重试」；不匹配 → `attempts + 1` 并 422「人机验证不正确」；通过 → 写 `consumed_at` 一次性消费）；随后查占用（409「该邮箱已被占用」）；`UPDATE users SET email = ?, updated_at = ?`；返回 `{ data: { user } }`（不轮换会话）。
3. 安全约束：明文码只在 SVG 图片里，库里只存 `code_hash`；挑战 10 分钟过期、最多 5 次尝试、通过即消费；`server/api/me/email-code.post.ts` 已删除，`server/utils/resend.ts` 已删除（阶段 5 清理，零调用方）；如需 Resend 邮箱验证码，恢复该工具文件即可；Worker Secret `RESEND_API_KEY` 仍在但不再使用。

### 4.5.1 human_checks（迁移 0011_v7_email_captcha.sql）

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | TEXT | PK | 随机 UUID |
| code_hash | TEXT | NOT NULL | 4 位验证码小写后的 SHA-256 hex（不存明文） |
| expires_at | TEXT | NOT NULL | 签发后 10 分钟（ISO UTC） |
| consumed_at | TEXT | NULL | 消费时间；NULL = 未使用 |
| attempts | INTEGER | NOT NULL DEFAULT 0 | 校验失败次数；≥ 5 拒绝 |
| created_at | TEXT | NOT NULL DEFAULT CURRENT_TIMESTAMP | |

索引：`idx_human_checks_expires (expires_at)`。

**预设头像**：`public/images/avatars/avatar-1.svg` … `avatar-8.svg`（手写代码 SVG，无外链）；设置页 8 个 `<button>`（`aria-pressed`、键盘可达）写入 `form.avatar_url = '/images/avatars/avatar-N.svg'`，沿用 `POST /api/me/profile` 与 `AVATAR_URL_RE` 校验，`BaseAvatar` 直接渲染。

### 4.6 email_verify_codes（迁移 0008_v3_email_verify.sql）

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | INTEGER | PK AUTOINCREMENT | |
| email | TEXT | NOT NULL | 目标新邮箱（小写归一化） |
| code_hash | TEXT | NOT NULL | 6 位验证码的 SHA-256 hex（不存明文） |
| expires_at | TEXT | NOT NULL | 签发后 10 分钟（UTC） |
| consumed_at | TEXT | NULL | 消费/作废时间；NULL = 未使用 |
| attempts | INTEGER | NOT NULL DEFAULT 0 | 校验失败次数；≥ 5 拒绝 |
| created_at | TEXT | DEFAULT CURRENT_TIMESTAMP | |

索引：`idx_email_verify_email (email, id DESC)`。

## 5. 社区：posts / comments / post_likes / post_favorites

### 5.1 posts
| 列 | 类型 | 约束 |
| --- | --- | --- |
| id | INTEGER | PK AUTOINCREMENT |
| author_id | INTEGER | NOT NULL REFERENCES users(id) |
| title | TEXT | NOT NULL CHECK (length(title) BETWEEN 1 AND 80) |
| content | TEXT | NOT NULL CHECK (length(content) BETWEEN 1 AND 5000) |
| tags | TEXT | DEFAULT '[]'（JSON 数组，≤4 个） |
| cover | TEXT | DEFAULT ''（可选图片外链） |
| status | TEXT | NOT NULL DEFAULT 'visible' CHECK IN ('visible','hidden','deleted') |
| like_count | INTEGER | NOT NULL DEFAULT 0 |
| comment_count | INTEGER | NOT NULL DEFAULT 0 |
| favorite_count | INTEGER | NOT NULL DEFAULT 0 |
| view_count | INTEGER | NOT NULL DEFAULT 0 |
| created_at | TEXT | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TEXT | DEFAULT CURRENT_TIMESTAMP |

索引：`idx_posts_status_created (status, created_at DESC)`、`idx_posts_author (author_id, created_at DESC)`。`tags` 不建索引；「推荐」= `status='visible'` 按 `like_count*3 + comment_count*2 + view_count*0.1` 或简单 `created_at DESC`（R6 定为按热度 `(like_count + comment_count) DESC, created_at DESC`）。

### 5.2 comments
一个表同时承载帖子评论和树洞回复（多态）：`target_type TEXT CHECK IN ('post','tree_hole')`、`target_id INTEGER NOT NULL`。
| 列 | 类型 | 约束 |
| --- | --- | --- |
| id | INTEGER | PK AUTOINCREMENT |
| target_type | TEXT | NOT NULL CHECK IN ('post','tree_hole') |
| target_id | INTEGER | NOT NULL |
| author_id | INTEGER | NOT NULL REFERENCES users(id) |
| content | TEXT | NOT NULL CHECK (length(content) BETWEEN 1 AND 1000) |
| status | TEXT | NOT NULL DEFAULT 'visible' CHECK IN ('visible','hidden','deleted') |
| created_at | TEXT | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TEXT | DEFAULT CURRENT_TIMESTAMP |

索引：`idx_comments_target (target_type, target_id, created_at ASC)`、`idx_comments_author (author_id)`。
**树洞匿名**：`target_type='tree_hole'` 时前端/公开 API 不返回 author_id 与昵称（只返回「匿名用户」或树洞自带 `anonymous_name`）；DM 层过滤字段。

### 5.3 post_likes / 5.4 post_favorites
`id`、`post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE`、`user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE`、`created_at`；`UNIQUE(post_id, user_id)`，索引 `idx_*_user (user_id, created_at DESC)`。
写接口用 `INSERT OR IGNORE` / `DELETE`，计数用 `UPDATE posts SET like_count = like_count + 1 WHERE id = ?`（同事务，D1 `batch`）。

## 6. 社交：friendships / friend_requests / banned_users

### 6.1 friendships（一对好友只存一行）
`id`、`user_a_id INTEGER NOT NULL REFERENCES users(id)`、`user_b_id INTEGER NOT NULL REFERENCES users(id)`、`created_at`、`CHECK (user_a_id < user_b_id)`、`UNIQUE(user_a_id, user_b_id)`。
索引：`idx_friendships_a (user_a_id)`、`idx_friendships_b (user_b_id)`。查询「我的好友」= `WHERE user_a_id = :me OR user_b_id = :me`，另一列即好友 id。

### 6.2 friend_requests
`id`、`from_user_id INTEGER NOT NULL REFERENCES users(id)`、`to_user_id INTEGER NOT NULL REFERENCES users(id)`、`message TEXT DEFAULT ''`（≤ 100 字）、`status TEXT NOT NULL DEFAULT 'pending' CHECK IN ('pending','accepted','rejected','cancelled')`、`created_at`、`updated_at`、`CHECK (from_user_id <> to_user_id)`。
索引：`idx_friend_requests_to (to_user_id, status)`、`idx_friend_requests_from (from_user_id, status)`。
同一对用户不重复 pending：写入前查（或唯一索引 `UNIQUE(from_user_id, to_user_id, status)` 不适用多状态，改应用层检查）。接受时：更新 request、插入 friendships、写两条 notifications（接受方给申请方）。

### 6.3 banned_users（双向 + 站点封禁二合一）
| 列 | 类型 | 约束 | |
| --- | --- | --- | --- |
| id | INTEGER | PK | |
| user_id | INTEGER | NOT NULL REFERENCES users(id) | 拉黑者（或站点封禁时的被禁者） |
| target_user_id | INTEGER | NULL REFERENCES users(id) | 被拉黑的人；NULL 表示站点级封禁 |
| reason | TEXT | DEFAULT '' | |
| created_at | | DEFAULT CURRENT_TIMESTAMP | |
| expires_at | TEXT | NULL | NULL=永久 |

规则：`user_id = me AND target_user_id = other` → 我拉黑的；`user_id = other AND target_user_id = me` → 拉黑我的；`target_user_id IS NULL` → 该用户被站点封禁。索引：`idx_banned_user (user_id)`、`idx_banned_target (target_user_id)`。封禁时同步 `users.status='banned'` 并删 sessions（R9）。

## 7. 私信（异步 + 轮询）：conversations / conversation_members / messages

### 7.1 conversations
`id`、`created_by INTEGER NOT NULL REFERENCES users(id)`、`last_message_id INTEGER NULL`（冗余，排序用）、`last_message_at TEXT NULL`、`created_at`、`updated_at`。一对一唯一：另建 `pair_key TEXT NOT NULL UNIQUE`（`min(id)+':'+max(id)`），防重复会话。
索引：`idx_conversations_last (last_message_at DESC)`。

### 7.2 conversation_members
`id`、`conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE`、`user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE`、`last_read_message_id INTEGER DEFAULT 0`、`unread_count INTEGER NOT NULL DEFAULT 0`、`joined_at TEXT DEFAULT CURRENT_TIMESTAMP`、`UNIQUE(conversation_id, user_id)`。索引：`idx_conv_members_user (user_id, conversation_id)`。

### 7.3 messages
| 列 | 类型 | 约束 |
| --- | --- | --- |
| id | INTEGER | PK AUTOINCREMENT |
| conversation_id | INTEGER | NOT NULL REFERENCES conversations(id) ON DELETE CASCADE |
| sender_id | INTEGER | NOT NULL REFERENCES users(id) |
| body | TEXT | NOT NULL CHECK (length(body) BETWEEN 1 AND 2000) |
| type | TEXT | NOT NULL DEFAULT 'text' CHECK IN ('text','system') |
| created_at | TEXT | DEFAULT CURRENT_TIMESTAMP |
| read_at | TEXT | NULL |
| deleted_at | TEXT | NULL（软删，不给对方展示；R7 可暂不做） |

索引：`idx_messages_conv (conversation_id, id)`（增量拉取 `id > :after ORDER BY id ASC LIMIT 50`）、`idx_messages_sender (sender_id)`。
**异步方案**：不建 WebSocket / 不建长连接。客户端进入会话后 `setInterval` 每 5 秒 `GET /api/chat/conversations/:id/messages?after=<lastId>`；列表页每 10 秒拉 `GET /api/chat/unread` 总未读数；`document.hidden` 时暂停；`onUnmounted` 清理。发送 `POST .../messages` 乐观追加，返回真实行后替换。**权限**（v3 V3 / D-038 更新）：必须是 conversation_members 成员且双方非拉黑/封禁；**任何登录用户可向任意其他用户建房**（不再要求好友关系），`self` 400 / 不存在 404 / 拉黑双向 403；既有会话在黑名单建立后发送同样被 `sendMessage` 的 `blocked` 分支拦截（403）。

## 8. 通知：notifications
`id`、`user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE`（接收者）、`actor_id INTEGER NULL REFERENCES users(id)`（触发者，系统通知 NULL）、`type TEXT NOT NULL CHECK IN ('friend_request','friend_accepted','comment','like','favorite','system','admin')`、`title TEXT NOT NULL`、`content TEXT DEFAULT ''`、`link TEXT DEFAULT ''`（站内路径）、`is_read INTEGER NOT NULL DEFAULT 0 CHECK IN (0,1)`、`created_at`。
索引：`idx_notifications_user (user_id, is_read, created_at DESC)`。

## 9. 时光胶囊：time_capsules
`id`、`user_id INTEGER NOT NULL REFERENCES users(id)`、`title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 80)`、`content TEXT NOT NULL`（未到 `open_at` 时 API 不返回）、`open_at TEXT NOT NULL`（`YYYY-MM-DD HH:MM:SS` UTC，≥ 创建时间 +1 天）、`is_public INTEGER NOT NULL DEFAULT 0`（开启后是否公开到社区共读）、`created_at`、`updated_at`。
索引：`idx_capsules_user (user_id, open_at)`、`idx_capsules_public (is_public, open_at DESC)`。
可见性：本人可读自己的全部（未开启只返回标题/日期/倒计时）；他人只能读 `is_public=1 AND open_at <= datetime('now')` 的；服务端在 SELECT 时按条件裁剪 `content`（永远不要先取全文再前端隐藏）。

## 10. 情绪树洞：tree_holes
`id`、`author_id INTEGER NOT NULL REFERENCES users(id)`（仅服务端用于「我的树洞」与管理员，公开 API 永不返回）、`anonymous_name TEXT NOT NULL DEFAULT ''`（展示的匿名昵称，空则服务端生成「树洞旅人 #<id后两位>」）、`content TEXT NOT NULL CHECK (length(content) BETWEEN 1 AND 2000)`、`mood TEXT DEFAULT 'calm' CHECK IN ('happy','calm','tired','low','excited')`、`visible INTEGER NOT NULL DEFAULT 1 CHECK IN (0,1)`（管理员可隐藏）、`reply_count INTEGER NOT NULL DEFAULT 0`、`created_at`、`updated_at`。
索引：`idx_tree_holes_visible (visible, created_at DESC)`、`idx_tree_holes_author (author_id, created_at DESC)`。回复存 `comments`（`target_type='tree_hole'`）。

## 11. 勋章：badges / user_badges
### 11.1 badges
`id`、`code TEXT NOT NULL UNIQUE`（如 `streak_7`）、`name TEXT NOT NULL`、`description TEXT DEFAULT ''`、`icon TEXT DEFAULT '🏅'`（emoji 或内置标识，不生成图片）、`condition_type TEXT DEFAULT 'manual' CHECK IN ('manual','checkin_streak','post_count','like_received')`、`condition_value INTEGER DEFAULT 0`、`sort_order INTEGER DEFAULT 0`、`created_at`。
**R2 默认 9 枚勋章（`seeds/seed.sql` 落库；DESIGN_SYSTEM/IA 仅给示例未定义 9 枚，此处定稿并记 D-026）**：

| id | code | name | icon | condition_type / value |
| --- | --- | --- | --- | --- |
| 1 | first_checkin | 第一次打卡 | 🌱 | manual / 0 |
| 2 | first_post | 第一次发帖 | ✏️ | post_count / 1 |
| 3 | streak_7 | 连续打卡 7 天 | 📅 | checkin_streak / 7 |
| 4 | streak_30 | 连续打卡 30 天 | 🔥 | checkin_streak / 30 |
| 5 | streak_100 | 连续打卡 100 天 | 🏆 | checkin_streak / 100 |
| 6 | liked_10 | 收获 10 个赞 | 👍 | like_received / 10 |
| 7 | first_reply | 第一次助人回复 | 💬 | manual / 0 |
| 8 | first_friend | 结交第一位好友 | 🤝 | manual / 0 |
| 9 | first_capsule | 写下第一封时光胶囊 | ✉️ | manual / 0 |

### 11.2 user_badges
`id`、`user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE`、`badge_id INTEGER NOT NULL REFERENCES badges(id) ON DELETE CASCADE`、`awarded_at TEXT DEFAULT CURRENT_TIMESTAMP`、`awarded_by INTEGER NULL REFERENCES users(id)`（NULL=自动）、`UNIQUE(user_id, badge_id)`。索引：`idx_user_badges_user (user_id)`。

## 12. 管理：announcements
`id`、`title TEXT NOT NULL`、`content TEXT NOT NULL`、`pinned INTEGER NOT NULL DEFAULT 0`、`active INTEGER NOT NULL DEFAULT 1`、`author_id INTEGER NOT NULL REFERENCES users(id)`、`created_at`、`updated_at`。索引：`idx_announcements_active (active, pinned DESC, created_at DESC)`。

## 13. 可见性与权限约束汇总

| 数据 | 访客 | 登录用户 | 管理员 | 站长 |
| --- | --- | --- | --- | --- |
| diaries/resources/works（v3 V2 / D-037） | `published=1 AND is_public=1` | 同 + 自己的全部 | 同（三套 CRUD 不越权，非作者 403） | 同 admin |
| checkins | `published=1` 只读 | 同 | 同 | 同 |
| posts | `status='visible'` 只读 | 读 + 写自己的 + 赞/藏/评 | 隐藏/删除任意 | 同 admin + 置顶（`POST /api/posts/:id/pin`） |
| comments | `status='visible'` 读 | 写 + 删自己的 | 隐藏/删除 | 同 admin |
| users 公开字段 | nickname/avatar/bio/signature/target_*/role(不显示)/created_at | 同 | + email/status/last_login | 同 admin，另可改角色 |
| friendships/friend_requests | 不可见 | 仅自己相关 | 不可读（除举报处理） | 同 |
| conversations/messages | 不可见 | 仅成员 | 不可读 | 不可读（隐私，仅处理举报时可导出计数不读正文） |
| notifications | 不可见 | 仅 `user_id=me` | 仅自己的 | 同 |
| time_capsules | 仅 `is_public=1 AND open_at<=now` 的 content | 同 + 自己全部 | 同 | 同 |
| tree_holes | `visible=1`，不暴露 author_id | 同 + 投递 + 自己的全部 | `visible=0` 管理 | 同 admin |
| badges | 定义公开 | 同 | 增删改 + 发放 | 同 admin |
| announcements | `active=1` 读 | 同 | 增删改 | 同 admin |
| banned_users | 不可见 | 仅自己的拉黑列表 | 站点封禁 | 同 admin |
| sessions | 不可见 | 仅自己（退出） | 不可读 token | 同 |
| attachments（v6） | 不暴露列表接口；URL 为 Supabase 公共读 | 上传（登录 + 限流 20/10min）+ 删自己的 | 同 user（删：本人或 owner） | 删任意 |
| tool_shortcuts（v6） | 读全部（GET 公开） | 读 | 读 | 增 / 改 / 删 |

**写操作统一规则**（R2/R3 实现）：每个 `POST/PATCH/DELETE` 先 `requireUser`；属主校验（作者/成员/本人）；角色校验 `requireAdmin`；返回 401（未登录）/403（无权限）/404（不可见对象，不泄漏存在性）/422（校验失败）。

## 14. 索引汇总（新增）
除各表内已注明的 UNIQUE 自带索引外：
- `idx_users_role`、`idx_users_status`
- `idx_sessions_user`、`idx_sessions_expires`、`idx_sessions_last_seen`
- `idx_posts_status_created`、`idx_posts_author`
- `idx_comments_target`、`idx_comments_author`
- `idx_post_likes_user`、`idx_post_favorites_user`
- `idx_friendships_a`、`idx_friendships_b`
- `idx_friend_requests_to`、`idx_friend_requests_from`
- `idx_conversations_last`、`idx_conv_members_user`
- `idx_messages_conv`、`idx_messages_sender`
- `idx_notifications_user`
- `idx_capsules_user`、`idx_capsules_public`
- `idx_tree_holes_visible`、`idx_tree_holes_author`
- `idx_user_badges_user`
- `idx_banned_user`、`idx_banned_target`
- `idx_announcements_active`
- `idx_rate_limits_window`（v3 V3 / 迁移 0007）
- `idx_email_verify_email (email, id DESC)`（v3 V4 / 迁移 0008）
- `idx_resources_subject`、`idx_resources_published`、`idx_resources_owner`、`idx_resources_public`（v4 / 迁移 0009 重建 resources 时重建）
- `idx_posts_pinned_created (pinned DESC, created_at DESC)`、`idx_attachments_owner (owner_id)`、`idx_attachments_kind (kind)`、`idx_tool_shortcuts_order (sort_order, id)`（v6 / 迁移 0010）

## 15. 迁移与 seed 计划（R2 执行）

1. `migrations/0002_v2_auth.sql`：users、sessions。
2. `migrations/0003_v2_community.sql`：posts、comments、post_likes、post_favorites。
3. `migrations/0004_v2_social_chat.sql`：friendships、friend_requests、banned_users、conversations、conversation_members、messages、notifications。
4. `migrations/0005_v2_features.sql`：time_capsules、tree_holes、badges、user_badges、announcements。
5. `seeds/seed.sql`（R2 已落地，幂等：按逆外键顺序 DELETE 24 表后固定 id 重灌）：保留 v1 六表数据（site_config 11 行 + 新增 2 行共 13 行、checkin_items 3、diaries 5、checkins 13、resources 5、works 4）；新增 9 枚基础勋章（见 §11.1 表：`first_checkin`、`first_post`、`streak_7`、`streak_30`、`streak_100`、`liked_10`、`first_reply`、`first_friend`、`first_capsule`，DESIGN_SYSTEM/IA 只给了示例，未定义 9 个，R2 在 seed 定稿并在 DECISIONS D-026 记录）、公告 1 条、站长 `admin@example.com`（昵称 Zelm；初始密码由部署时环境变量 `OWNER_INITIAL_PASSWORD` 注入哈希写入 seed，上线后必须改密；README/SECRETS 注明）、3 个测试用户与示例数据（posts 3、comments 3、post_likes 4、post_favorites 2、friendships 2、friend_requests 2、banned_users 1、conversations 2、conversation_members 4、messages 4、notifications 3、time_capsules 2、tree_holes 2、user_badges 5）供 R3+ 验证；不写死真实密钥。（R10 定稿：`site.title` 改「研友自习室」、`nav.items` 改 v2 七项导航、`announcements` 写 2 条示例——只改 INSERT 值，未改表结构；本地以 `wrangler d1 execute DB --local --file seeds/seed.sql` 重灌为干净最终态）
6. 既有 `site_config` 键扩充（v2 历史）：`nav.items` json、`community.recommend.rule`、`online.fallback`（后两键已于 v4 从白名单移除）。
7. `migrations/0006_v3_content_ownership.sql`（v3 V2）：diaries/resources/works 加 `user_id` 与 `is_public`。
8. `migrations/0007_v3_rate_limit.sql`（v3 V3）：`rate_limits(key TEXT PRIMARY KEY, count INTEGER NOT NULL, window_start INTEGER NOT NULL)` + `idx_rate_limits_window`。
9. `migrations/0008_v3_email_verify.sql`（v3 V4）：`email_verify_codes`（见 §4.6）。
10. `migrations/0009_v4_resource_subjects.sql`（v4）：重建 `resources` 为四科目 CHECK + `json_valid(tags)` + `user_id` FK + `is_public`，映射 `stats→math`、`cs408→major`，重建 4 索引。
10a. `migrations/0010_v6.sql`（v6，8 commands）：`ALTER TABLE posts ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0,1))` + `idx_posts_pinned_created`；`CREATE TABLE attachments`（id / owner_id FK users ON DELETE CASCADE / kind CHECK IN ('avatar','diary','resource','work','post') / mime / size_bytes / storage_path UNIQUE / original_name / created_at）+ `idx_attachments_owner` + `idx_attachments_kind`；`CREATE TABLE tool_shortcuts`（id / title / url / sort_order DEFAULT 0 / created_by FK users / created_at）+ `idx_tool_shortcuts_order`。本地 `migrations apply` 报 No migrations to apply（已应用），远程 apply 成功 8 commands。
11a. **v6 seed（历史）**（`seeds/seed.sql`，幂等）：DELETE 增 `tool_shortcuts` / `attachments`（共 28 表）；`posts` INSERT 列尾加 `pinned`（3 条均为 0）、`tags` 改 `[]`（去分区）；`tool_shortcuts` / `attachments` 不写样例（空）；其余同 v5（users 4、friendships 5、site_config 10 键、announcements active 0、diaries/resources/works 0）。
11. **v5 seed 定稿**（在 v4 基础上：`checkins` / `checkin_items` / `time_capsules` / `tree_holes` 不再写入样例，DELETE 语句与表结构保留；`friendships` 5 行含 (1,2)(1,3)(1,4)(2,3)(2,4)；posts 3 条 tags 改「交流/使用说明」「学习/求助」「学习/进度」；badges 5 条 first_post/liked_10/first_friend/first_resource/first_work、user_badges 3 行；announcements 文案去「打卡」）。
12. **v4 seed 定稿**（`seeds/seed.sql`，幂等）：`site_config` 收敛为 9 键（site.title / site.slogan / site.description / nav.items / home.hero.subtitle / home.hero.note / home.hero.slogans / resources.subjects / home.countdown.date）；`nav.items` 7 项含 `tools`；`resources.subjects` 四类；`home.countdown.date = 2027-12-18`；`diaries`/`resources`/`works` 三表不灌样例（仅注释）；`announcements` 全部 `active = 0`；posts 2/3 科目口径改数学/专业课。

## 16. 数据流与 API 约定（R2–R9 参考）

- 读接口（v4 增补）：`GET /api/public-feed?page=&pageSize=`（`queries/publicFeed.ts`：三表 `published=1 AND is_public=1` 的 UNION ALL 按 `created_at DESC, id DESC` 分页，再按 kind 批量取详情并保序；返回 `{ items, page, pageSize, total, hasMore }`，`items` 元素为 `{ kind:'diary'|'resource'|'work', id, created_at, diary|resource|work }`）。
- 读接口（v6 增补）：`GET /api/tool-shortcuts`（公开，按 `sort_order ASC, id ASC`，返回 `{ data: { items } }`）；`GET /api/posts?tab=latest|hot|public|mine&sort=&page=&pageSize=`（tab 四选一，sort 默认由 tab 推导；`public` 返回空页；`mine` 未登录 401；置顶帖 `pinned=1` 优先排序）。
- 写接口（v6 增补）：`POST /api/attachments`（multipart file + kind；登录 + 限流 `attachments:upload` 20/10min；5MB 上限；15 种 MIME + 魔数校验；Supabase Storage 上传；未配置 503）、`DELETE /api/attachments/:id`（本人或 owner，`attachments:delete` 30/10min）、`POST /api/posts/:id/pin`（仅 owner，body `{pinned:0|1}`，`posts:pin` 60/10min）、`POST /api/tool-shortcuts` / `PUT /api/tool-shortcuts/:id` / `DELETE /api/tool-shortcuts/:id`（仅 owner，`tool-shortcuts:write` 60/10min）。
- 读接口（v5 增补）：`GET /api/users/search?q=`（需登录；公开字段 id/nickname/avatar_url/signature + relation friend|pending|none；排除自己与双向黑名单；站长 id=1 排前；LIMIT 10；限流 30/min/uid；`q` 为空 400「请输入昵称关键词」）。
- v5 删除的接口：`/api/checkins`、`/api/checkin-items`、`/api/time-capsules/**`、`/api/tree-holes/**`（路由 404，表仍在数据库）；`/api/admin/content` 的 `type` 仅接受 `posts|comments`。
- 读接口（R10 最终落地）：`GET /api/auth/me`、`/api/site-config`、`/api/announcements`（公告卡：游客可读，active=1）、`/api/posts`、`/api/posts/:id`、`/api/posts/:id/comments`、`/api/friends`、`/api/friend-requests`、`/api/conversations`、`/api/conversations/:id/messages?after=`、`/api/notifications`、`/api/users/:id`（公开名片白名单）、`/api/me/badges`、`/api/blacklist`、`/api/time-capsules`（±/:id）、`/api/tree-holes`（±/:id/replies）、`/api/admin/*`（`requireAdminOrOwner` / `requireOwner`）。
- 写接口（v4 补记）：三内容作者 API `POST /api/diaries|/api/diaries/:id`（PUT/DELETE 语义由 POST 路由承载，见 IA/DECISIONS D-037/D-041）、`POST /api/resources`、`POST /api/works`；`/api/posts?tab=public` 不提供（前端走 `/api/public-feed`）。
- 写接口（R10 最终落地，均 POST，统一过 `server/middleware/api-readonly.ts` 白名单）：`POST /api/auth/register|login|logout`、`POST /api/posts`、`POST /api/posts/:id/like|favorite|comments`、`POST /api/posts/:id/comments/:commentId/remove`、`POST /api/friends/:id/remove`、`POST /api/friend-requests`、`POST /api/friend-requests/:id/accept|reject`、`POST /api/conversations`、`POST /api/conversations/:id/read`、`POST /api/conversations/:id/messages`、`POST /api/notifications/:id/read`、`POST /api/notifications/read-all`、`POST /api/me/profile`、`POST /api/blacklist`、`POST /api/blacklist/:id/remove`、`POST /api/time-capsules`、`POST /api/tree-holes`、`POST /api/tree-holes/:id/replies`、`POST /api/admin/users/:id/role|status|delete`、`POST /api/admin/content/:id/delete`、`POST /api/admin/site-config`。
- 统一响应：成功 `{ data }`（或沿用 v1 顶层字段），失败 `{ statusCode, message }`；错误码 401/403/404/409/422/429。
- 写接口全部走 Nitro event handler + `server/utils/db.ts` 的 `getDb(event)`；密码/令牌只锁在 `server/utils/auth.ts`。

## 17. 安全与实关约束（硬）

1. `password_hash`/`password_salt`/`token_hash` 绝不进任何 API 响应；查询用户时显式列字段。
2. 会话 cookie 设 `HttpOnly`，XSS 读取不到；写操作同时校验会话 + 请求来源（同源，CSRF 防护靠 `SameSite=Lax` + 写接口校验 `Content-Type: application/json`）。
3. 所有用户输入长度在 DB CHECK 与 API 校验双保险；输出到页面由 Vue 转义；不把用户内容当 HTML（树洞/帖子正文纯文本）。
4. 限流：R2 已拍板**不引 `rate_limits` 表、不引 KV，注册/登录限流本轮不做**（保持 24 表）；发帖/树洞投递限流留后续阶段再定。登录失败统一返回「邮箱或密码不正确」，不暴露账号是否存在。
5. 软删优先：posts/comments `status='deleted'`；users `status='deleted'` 清邮箱/昵称脱敏（R9）。
6. 管理员不可封禁 owner；owner 不可被降级（仅数据库手动）。

## 18. 待确认项

- P-005：**closed（v2 R10，用户拍板）**——全程 D1 原生查询层 + 原生 `.sql` 迁移，不引 drizzle（见 DECISIONS D-034）。
- 限流：v3 V3（D-038）已落地 `rate_limits` 表（迁移 0007）+ `server/utils/rate-limit.ts` + `server/middleware/rate-limit.ts`，固定窗口计数、超限 429 + `Retry-After`；R2 当时「不引 rate_limits」的结论自 v3 V3 起失效（表数 24 → 25）。
- 账号安全：v3 V4（D-039）已落地 `email_verify_codes`（迁移 0008，表数 25 → 26；v7 起不再使用；改由 `human_checks` 承担人机验证，迁移 0011，表数 28 → 29）；改密码吊销全部会话；改邮箱改为图形验证码人机验证后直接更换（不再发邮件、无 503 依赖）；改邮箱不轮换会话；注册不做邮箱验证。
- v6（D-044）：迁移 0010 增 `attachments` / `tool_shortcuts` + `posts.pinned`，表数 26 → 28；附件二进制存 Supabase Storage（`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET`，默认桶 `zelm-attachments`），D1 只存元数据行；正文附件以 `![name](url)` / `[name](url)` 标记行存进日记 / 作品 / 帖子正文末尾；线上未配置 Supabase 时上传接口 503「存储服务尚未配置，请联系站长」。
- v9（D-047）：迁移 0013 给 `users` 加隐私四列（`show_profile` / `show_diaries` / `show_resources` / `show_works`，DEFAULT 1），表数仍 29；`GET/POST /api/me/privacy`；公开流与三类内容查询/详情按作者开关裁剪；注册与资料保存 `avatar_url` 限八预设白名单（`AVATAR_PRESETS`），seed 给现有用户补头像。
- v4（D-041）：迁移 0009 重建 `resources`，表数不变（26）；`/api/public-feed` 聚合公开内容；`site_config` 移除 `home.hero.title` / `footer.note` / `online.fallback` / `community.recommend.rule` 四个键的读写。
- 大树洞匿名昵称规则：v5（D-043）起时光胶囊 / 情绪树洞对外入口与代码已删除，`time_capsules` / `tree_holes` 表保留不删、不加迁移、无 seed 样例；`anonymous_name` 列随之冻结不再写入。

## 19. 文档索引与版本

| 文档 | 当前版本 | 状态 |
| --- | --- | --- |
| `docs/PROJECT_BRIEF.md` | v3.8 | v10 更新 |
| `docs/IA.md` | v4.1 | F4 同步：/me/favorites、/admin/reports、/admin/dashboard 与工具云同步入口 |
| `docs/DATABASE.md` | v3.13 | 本文件（F4 迁移 0015，31 表） |
| `docs/DESIGN_SYSTEM.md` | v2.16 | 苔绿窗台主题 + F4 |
| `docs/DECISIONS.md` | v1.49 | 追加 D-055（F4） |
| `docs/PROGRESS.md` | v4.10 | v10 已上线；T1–T6、P0–P3、F1–F4 本地完成 |
| `docs/HANDOFF.md` | v4.7 | 交付说明、部署清单、管理后台六模块权限表 |
| `docs/ACCEPTANCE.md` | v4.7 | v10 验收 + 阶段 1–10 + U0–U4 + T1–T6 + P0–P3 + F1–F4 本地验收 |
| `docs/SECRETS.md` | v2.0 | v10 部署摘要 + 阶段加固密钥口径 |
| `README.md` | v4.0 | 仓库说明与本地使用（苔绿窗台主题 + F1–F4） |

12a. `migrations/0011_v7_email_captcha.sql`（v7，3 commands）：`CREATE TABLE human_checks`（id TEXT PK / code_hash / expires_at / consumed_at / attempts DEFAULT 0 / created_at）+ `idx_human_checks_expires (expires_at)`；本地已应用（表 29 张），远程 apply --remote 成功。
13a. **v7 seed**（`seeds/seed.sql`）：DELETE 增 `human_checks`（共 29 表）；v7 未重灌远程 seed（保留用户数据）。
14a. **v7 接口改动**：新增 `GET /api/captcha`（公开，30/min/IP）；`POST /api/me/email` body 改 `{ new_email, captcha_id, captcha_code }`（10/15min/账号）；删除 `POST /api/me/email-code`；`email_verify_codes` 表保留不再使用；`server/utils/resend.ts` 已于阶段 5 删除（如需 Resend 邮箱验证码，恢复该工具文件即可）。
15. `migrations/0013_v9_privacy.sql`（v9，5 commands）：`ALTER TABLE users ADD COLUMN show_profile/show_diaries/show_resources/show_works INTEGER NOT NULL DEFAULT 1 CHECK (... IN (0,1))`；本地与远程均已应用，表数仍 29。
16. **v9 seed**（`seeds/seed.sql`）：users 四行补 `avatar_url`（`/images/avatars/avatar-1..4.svg`）；远程重灌。
17. **v9 接口**：`GET/POST /api/me/privacy`（登录，60/10min/uid；POST 校验四布尔）；公开流与 `/api/diaries|resources|works`（authorId）与单条详情按作者开关裁剪；注册 `POST /api/auth/register` 与 `POST /api/me/profile` 的 `avatar_url` 限八预设白名单（非预设 422）。
19. `migrations/0015_v11_f4.sql`（F4，7 commands）：新增 `user_tools`（id / user_id FK ON DELETE CASCADE / tool_key CHECK IN (todo,week,pomodoro,stopwatch,breathing,countdown) / payload TEXT CHECK json_valid / updated_at / UNIQUE(user_id,tool_key) + idx_user_tools_user）与 `reports`（id / target_type CHECK IN (post,comment) / target_id / reporter_id FK / reason 1–500 / status pending|resolved|dismissed / handled_by / handled_at / created_at + 3 索引）；31 张表；仅本地 D1 已应用，未部署；0000–0014 不动。

18. `migrations/0014_v10_weather.sql`（v10，9 commands）：重建 `diaries` 表——`diaries_new`（id / title / date / content / **weather TEXT NOT NULL DEFAULT 'sunny' CHECK IN ('sunny','cloudy','overcast','rain','windy')** / slug UNIQUE / published / created_at / user_id / is_public）→ INSERT SELECT 映射旧 mood → DROP 旧表 → RENAME → 重建 `idx_diaries_published` / `idx_diaries_date` / `idx_diaries_owner` / `idx_diaries_public`；表数仍 29；不改 0000–0013。
19. **v10 seed**：`seeds/seed.sql` 的 site_config `moods` 行改 `weather`（5 项天气含 emoji）；远程未重灌 seed，仅把远程 site_config 的 moods 行 UPDATE 为 weather 行；旧日记数据（远程现有 0 条）按映射保留。
20. **v10 接口/查询**：`queries/diaries.ts`、`queries/publicFeed.ts`、`server/api/diaries/**`、`server/utils/content.ts`（`parseWeather`）全链路列名改 `weather`；`GET /api/site-config` 返回 `weather` 键（无 `moods`）。

## 六张遗留表：已建表未启用（阶段 10 标注）

以下 6 张表结构在迁移中已就绪（0000–0011 建表，本轮不改迁移），但**当前业务代码零引用**（grep 仅出现在 docs / migrations / seeds / tests 与 README 历史说明），读写接口已随对应功能下线：

| 表 | 建表迁移 | 原用途 | 当前状态 | 后续启用路径 |
| --- | --- | --- | --- | --- |
| `checkin_items` | 0000 | 每日打卡项 | 无业务代码引用 | 需新增 queries/checkins.ts、GET/POST API、路由与页面，并登记 write-route-registry / rate-limit-rules |
| `checkins` | 0000 | 每日打卡记录 | 无业务代码引用 | 同上（与 checkin_items 成对启用） |
| `time_capsules` | 0005（v2） | 时光胶囊 | 无业务代码引用（v5 页面/API 下线） | 需新增 queries、API、`/time-capsules` 路由与权限规则 |
| `tree_holes` | 0005（v2） | 情绪树洞 | 无业务代码引用（v5 页面/API 下线；`comments` 仍保留 target_type='tree_hole' 历史兼容） | 需新增 queries、API、`/tree-holes` 路由与匿名/登录规则 |
| `email_verify_codes` | 0008（v3 V4） | 改邮箱邮件验证码 | 无业务代码引用（v7 起图形验证码 `human_checks` 替代；`server/utils/resend.ts` 已于阶段 5 删除） | 恢复 Resend 工具与 `/api/me/email-code`、`/api/me/email` 发码分支，再接入本表 |
| `human_checks` | 0011（v7） | 改邮箱人机验证挑战 | 无业务代码引用（v8 起邮箱不可改、相关接口删除） | 恢复 `server/utils/captcha.ts` 与 `GET /api/captcha`、`POST /api/me/email` 校验分支 |

- 口径：表与索引保留、不在 seed 灌样例（seed 的 DELETE 列表仍含这 6 表），启用时不需要新迁移即可直接写 queries；若改列再追加 `migrations/0015+`。
- 账号导出/注销（阶段 10）：`GET /api/me/export`、`POST /api/me/delete` **不读写**这 6 张表（导出的 8 个集合为 profile / diaries / resources / works / posts / comments / tool_shortcuts / notifications；注销只置 `users.status='deleted'`、删 `sessions`、清内容附件）。
- 阶段 10 新增查询层 `queries/account.ts`（`collectUserExport`、`collectUserContentForCleanup`、`deleteUserAccount`），全部参数化；导出 profile 列白名单 `EXPORT_PROFILE_COLUMNS` 不含 email / password_hash / password_salt / token_hash。

## 阶段 5 清理说明（m15005）

- 已删除零调用方的 `components/FriendItem.vue`、`components/FriendRequestItem.vue`、`server/utils/resend.ts`；`components/AnnouncementBar.vue` 保留（阶段 6 启用）。
- 如需 Resend 邮箱验证码，恢复该工具文件即可（`server/utils/resend.ts` 为原生 fetch 实现，无 SDK 依赖；对应 Worker Secret `RESEND_API_KEY` 仍在）。
- `types/content.ts` 的 `FriendItem` / `FriendRequestItem` 类型与 `queries/friends.ts` 的查询保留（接口仍返回好友/申请数据，仅删除未使用的展示组件）。
