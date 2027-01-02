# Zelm Postgraduate Room · 决策记录

> 阶段：v10（已上线，D-048）+ U0–U4 深色星空换肤（D-049）+ v2.11 暖灯书房换色（D-050）+ T1–T5 苔绿窗台（D-051）+ T6 视觉修正（D-052）+ P0–P3 打磨（D-053）+ F1–F3 零迁移增强（D-054）+ F4 六项功能增强（D-055，以上均本地完成，部署轮另开）
> 文档版本：v1.49（v1 阶段线止于阶段 20；自 v2 R1 起沿用本文件追加；历史条目原文保留）
> 说明：记录已确定的产品、技术与协作决策，供后续阶段追溯；需求变化时先更新 [docs/PROJECT_BRIEF.md](./PROJECT_BRIEF.md) 再补充或修订这里。

> v2 说明：D-001 ~ D-024 为 v1 阶段线的历史决策记录；凡与 D-025 或 v2 文档冲突之处（定位、用户与角色、数据库表、视觉风格、旧预留专区入口等），一律以 D-025 及 v2 版 PROJECT_BRIEF / IA / DATABASE / DESIGN_SYSTEM 为准。

## 已确定决策

### D-001 · 技术栈：Nuxt 3 + Nitro（cloudflare_module）运行于 Cloudflare Workers

- **内容**：前端 / SSR 采用 Nuxt 3（Vue 3），服务端由 Nitro 以 `cloudflare_module` 预设构建并部署到 Cloudflare Workers；生产环境不把 Node.js 专属运行时当作 SSR 环境。
- **原因**：Nuxt 3 的 SSR 与路由能力适合公开只读内容站的首屏输出；Nitro 官方提供 `cloudflare_module` 预设，可把 SSR 与 API 一并跑在 Workers 上，与部署链路一致。
- **影响范围**：全部服务端代码、依赖选型、构建与部署配置；验证项见 P-001 ~ P-003。

### D-002 · 路由与资源常量策略：ROUTE_PREFIX 与 ASSET_BASE

- **内容**：所有站内链接通过统一路由前缀常量 `ROUTE_PREFIX` 生成；所有静态资源路径通过 `ASSET_BASE` 常量生成。两者分开定义，禁止在页面、组件或配置中散落硬编码路径。
- **当前路由约定（阶段 1 确认）**：
  - 首页：`/`
  - 自习室页面：`/study-room/life`、`/study-room/resources`、`/study-room/works`（相对站点前缀拼接）
  - 研究生：`/graduate`（P0 只保留导航入口，点击提示建设中；P1 补占位页内容）
- **原因**：未来自习室会降为个人总站二级入口；提前把路径收敛到常量，可避免迁移时全站搜索替换。
- **影响范围**：路由配置、导航、链接生成、图片路径解析（本地静态相对路径拼 `ASSET_BASE`，外链完整 URL 原样使用）、SEO 相关 URL。

### D-005 · 常量文件路径与迁移路径（阶段 1 新增）

- **内容**：
  - 常量统一存放于 `constants/routes.ts`（Nuxt 3 项目根目录下的 `constants/`，通过 `~/constants/routes` 导入），命名导出 `ROUTE_PREFIX` 与 `ASSET_BASE` 两个常量；可附带基于 `ROUTE_PREFIX` 派生的路由路径常量（如 `ROUTES.life`），派生值不得再次写死字符串。
  - 当前值：`ROUTE_PREFIX = '/study-room'`；`ASSET_BASE = ''`（当前根路径部署，图片路径直接拼 `/images/...`）。
  - 图片解析规则（写入同文件或配套工具函数，阶段 6/7 落地）：值以 `http://` / `https://` 开头视为外链，原样返回；其余视为本地相对路径，拼接为 `ASSET_BASE + '/images/' + 相对路径`。
  - 未来迁移：改子域或 `/study` 前缀时，只改 `constants/routes.ts` 中的两个常量 + 部署配置（域名、`baseURL`、静态资源路由），其余页面与组件不改。
- **原因**：单一文件、单一来源，迁移成本可预期；把"是否外链"的判断固化到工具函数，避免各处重复分支。
- **影响范围**：`constants/routes.ts`（阶段 6 创建）、路由表、导航组件、所有图片渲染处、`nuxt.config.ts` 中 baseURL / 资源路径配置、部署配置。

### D-003 · 只读展示层：无写入界面、服务端过滤、仅 GET API

- **内容**：网站是纯只读展示层。所有内容（日记、资料条目、作品卡片、打卡项定义、打卡记录、站点配置与导航首页文案）由站主通过 Cloudflare 控制台的 db 面板手动维护，图片由站主手动放入 `public/images/`。网站无注册、登录、发布、编辑、删除，也无后台管理界面。db 仅通过 wrangler binding 在 Workers 服务端访问，前端拿不到任何写句柄；对外只暴露 GET API，查询在服务端过滤 `published = true`（以及站点配置所需的启用条件）。
- **原因**：公开站点无账号体系，站主维护走控制台即可；只读保障必须由服务端访问边界与查询过滤保证，不依赖前端约定。
- **影响范围**：服务端数据访问层、API 路由、页面组件（不出现任何写入入口）、部署配置（不向前端注入写句柄或高权限凭据）。

### D-004 · 单一数据库约定：全栈仅使用 Cloudflare db

- **内容**：全栈使用 Cloudflare 生态，只有这一个 db。业务数据（diaries、checkins、resources、works、checkin_items）与站点配置（site_config）分表存放；不引入任何第二 db 或对象存储。图片使用仓库本地静态目录 `public/images/`，经 CDN 分发，db 表内只存路径或外链 URL。
- **原因**：符合既定范围；单一 db 简化绑定、备份与查询；静态图片走仓库避免额外存储服务。
- **影响范围**：表规划与迁移、数据访问层、环境变量 / binding、部署配置；任何新增持久化需求都需先回到本文档与 PROJECT_BRIEF 评审。

### D-006 · 阶段 1 验证结论汇总（技术架构验证）

> 本轮不碰代码，因此运行时类验证（需要可构建的 Nuxt 工程）保持 pending，并写明卡点与解锁条件；流程 / 设计类验证给出结论。

| 验证项 | 结论 | 验证方式 / 卡点 |
| --- | --- | --- |
| 1. Nitro `cloudflare_module` 预设构建 + 本地 `wrangler dev` | **pending** | 卡在：阶段 0 仅产出文档，工作区无 Nuxt 工程，本轮禁止碰代码。解锁条件：阶段 6 骨架落地后执行 `npm run build` 与 `npx wrangler dev`，确认 Worker 启动并响应首页请求。已核对 Nitro 官方文档：`preset: "cloudflare_module"`，构建后 `npx wrangler dev` 本地预览，`npx wrangler deploy` 部署。 |
| 2. GitHub push main → Workers 自动构建步骤 | **已确定（流程）** | 方式：依据 Cloudflare Workers Builds 的 GitHub 集成流程整理；落地验证放在阶段 16。步骤见下方 D-007。 |
| 3. P-001 db 绑定在 `wrangler dev` 本地读取 + migrations 初始化 | **pending** | 卡在：无 Nuxt 工程、未创建 db 与 wrangler 配置。解锁条件：阶段 6/7 创建 wrangler 配置（`DB` 绑定）、执行 `wrangler db migrations create/apply --local` 建表并写入种子数据，在 `wrangler dev` 下 `GET /api/health` 返回读取结果。binding 占位名固定为 `DB`，本项目仅此一个 db 绑定。 |
| 4. P-002 Nuxt SSR 首屏取数在 Workers 环境 | **pending** | 卡在：无 Nuxt 工程，无法运行 SSR。解锁条件：阶段 6/7 在页面 setup / `useAsyncData` 或服务端 composable 中通过 `event.req.runtime.cloudflare.env.DB`（或 Nitro 提供的平台访问入口）读取 db，在 `wrangler dev` 中确认首屏 HTML 含数据。 |
| 5. P-003 静态资源 base URL 与路径拼接 | **pending（规则已定）** | 规则已定：外链 `http(s)://` 原样使用；本地相对路径拼 `ASSET_BASE + '/images/' + 相对路径`。卡在：无 `public/images/` 与构建产物可验证。解锁条件：阶段 6 放置测试图片，构建后确认 `public/images/` 经 Workers 静态资源 / CDN 以 `ASSET_BASE` 前缀可访问。 |
| 6. 只读验证（前端无写句柄、仅 GET API、服务端过滤 `published=true`） | **已确定（设计约束），运行时待阶段 7 复核** | 方式：核对访问边界设计。仅服务端查询函数持有 `DB` 绑定；API 路由只注册 GET；所有列表查询 SQL 带 `WHERE published = 1` 类过滤；页面产物不含任何写入调用。阶段 7 用 curl 复核非 GET 方法返回 405。 |

### D-007 · GitHub push main → Workers 自动构建部署步骤（验证清单第 2 项）

- **内容**（阶段 16 落地执行，本轮只固化步骤）：
  1. 本地仓库初始化并关联 GitHub 远端，主分支为 `main`。
  2. Cloudflare 控制台 → Workers & Pages → 连接 GitHub 仓库，选择该项目。
  3. 配置构建：构建命令 `npm run build`（Nuxt 3 生成 Nitro 产物，`cloudflare_module` 预设）；部署命令 `npx wrangler deploy`（读取 wrangler 配置中的 Worker 名称、入口、`DB` 绑定与静态资源设置）。
  4. 确认仓库内 wrangler 配置声明 `DB` 绑定与兼容日期；生产环境变量 / Secrets 只在 Cloudflare 侧配置，不入库。
  5. 推送 `main` 触发构建；构建日志中出现 Nitro 产物输出与部署成功；访问 Workers 域名确认 SSR 首页可读。
  6. 回滚使用 Cloudflare 部署记录选择历史版本。
- **原因**：Cloudflare Workers Builds 可直接连接 GitHub 仓库，push 即构建；部署命令走 `wrangler deploy` 与 Nitro 文档一致。
- **影响范围**：仓库结构、wrangler 配置、Cloudflare 侧设置；本阶段不执行。

### D-008 · 数据库设计定稿：六表结构、只读查询约束与 `migrations/` 原生 SQL 迁移（阶段 2 新增）

- **内容**：表结构、字段、约束、索引、枚举、slug 规则、只读策略与示例数据规格全部写入 [docs/DATABASE.md](./DATABASE.md)，作为阶段 7 建表与接入的依据。要点：
  - 六表：`site_config`（key-value：`config_key UNIQUE` / `config_value` / `value_type` / `note` / `updated_at`）、`checkin_items`（`name UNIQUE` / `sort_order`）、`diaries`（title/date/content/mood/slug/published/created_at）、`checkins`（date/item_id/duration/note + `UNIQUE(date,item_id)`）、`resources`（subject/title/tags/url/published）、`works`（title/description/tags/cover/published）。
  - 所有主键 `INTEGER PRIMARY KEY AUTOINCREMENT`；`tags` 为 JSON 字符串（`CHECK json_valid`）；`published INTEGER NOT NULL DEFAULT 0 CHECK IN (0,1)`；`diaries.slug UNIQUE`（`^[a-z0-9][a-z0-9-]*$`，推荐 `{date}-{英文/拼音短标题}`，无合适词用 `{date}-{两位序号}`，创建后不改）。
  - 枚举：mood = `happy|calm|tired|low|excited`；subject = `math|english|politics|major`；均由 SQL `CHECK` 限定，中文显示名与顺序放 `site_config`（`moods` / `resources.subjects`）。
  - 索引入 2.8 汇总表（slug UNIQUE、`idx_diaries_published`、`idx_diaries_date`、`idx_resources_subject`、`idx_resources_published`、`idx_works_published`、`idx_checkins_date`、`idx_checkins_item_id`、`idx_checkin_items_sort_order`）。
  - 关键字规避：`order` → `sort_order`（checkin_items）；`desc` → `description`（works）；`key` → `config_key`。
  - 只读：所有对外 SELECT 带 `WHERE published = 1`；详情查询 `WHERE published = 1 AND slug = ?`；API 仅 `.get.ts` 路由；查询函数只导出 SELECT；前端无写句柄（binding 只在 Worker 内可访问，不进入 SSR payload 与浏览器产物）。
- **原因**：`site_config` 选 key-value 是因为配置项随改版增删、避免反复 `ALTER TABLE`；日期用 `TEXT YYYY-MM-DD`、时间戳用 SQLite `CURRENT_TIMESTAMP`；`published` 默认 0 让站主手动发布前不可见。
- **migrations 方案（待确认项 P-005）**：推荐**原生 `.sql` 迁移**放 `migrations/0000_init.sql`，用 wrangler 自带的 `wrangler d1 migrations create/apply` 管理（本地已核对 wrangler 4.123.0 这些子命令存在：`d1 migrations create/list/apply`、`d1 execute --local --file`），零新增依赖。**drizzle-kit / drizzle-orm 不引入**，是否采用单列为待确认（用户明确确认后再评估，需新增至少两个依赖）。
- **影响范围**：阶段 7 `migrations/`、`seeds/`、服务端查询函数与 GET API 命名约定；表结构不含域名/部署路径，迁移不改表。

### D-009 · 信息架构定稿：站点地图、数据→页面映射、信息层级与状态规划（阶段 3 新增）

- **内容**：站点信息架构写入 [docs/IA.md](./IA.md)（v1.0），作为阶段 6 骨架、阶段 7 数据接入、阶段 10–13 逐页开发的口径。要点：
  - 站点地图：`/`（首页，独立顶层）、`ROUTES.life` → 详情 `ROUTES.lifeDetail`、`ROUTES.resources`、`ROUTES.works`、`/graduate`（P0 仅导航入口）。自习室三页全部挂 `ROUTE_PREFIX`。
  - 文件命名：阶段路线图原写 `docs/INFORMATION_ARCHITECTURE.md`，按阶段 3 指令改用 `docs/IA.md`，不再另建文件。
  - 路由不写死：`constants/routes.ts` 在阶段 6 导出 `ROUTE_PREFIX`、`ASSET_BASE` 与派生 `ROUTES`（home、life、lifeDetail、resources、works、graduate 为 null）；页面只引用 `ROUTES.*`，不出现第二处路径字符串。
  - 导航：`nav.items` 只采用 `key`/`label`，`href` 由 `ROUTES[key]` 派生，忽略 DATABASE.md 种子示例里的 `to` 字段；未知 key 跳过；缺配置用代码默认五项；当前页高亮只命中一项（首页精确、生活记录覆盖详情前缀），高亮用 `aria-current="page"`；研究生项 P0 为按钮，原地提示"研究生专区建设中，敬请期待"，不跳转。
  - 数据→页面映射：`site_config` 由布局层一次读取并共享（页面不二次查询）；`diaries` 只在首页（最新 2 条摘要）与生活记录两页；`checkins` + `checkin_items` 只在生活记录列表（打卡项全量按 sort_order；打卡记录取 `checkins` 中实际存在的最多 7 个日期，无记录时不取系统当天）；`resources` 只在资料库（`?subject=` 白名单校验，非法值按未筛选处理）；`works` 只在作品（无筛选）。列表全部 `WHERE published = 1`；排序 diaries 按 `date DESC, created_at DESC, id DESC`，resources/works 按 `created_at DESC, id DESC`。列表只输出纯文本截断摘要（首页 60 字、列表 80 字），详情取全文。
  - 页面信息层级：每页区块顺序与"数据/静态"标注见 IA.md §4；首页摘要与打卡区为次要内容，Hero/入口卡片/列表/筛选条/卡片网格为主内容，页头页脚全站共用。
  - 状态规划：空态 H-1、L-1~L-6；详情未命中 D-1（404 语义）；错误 E-1（区块级）/E-2（整页）；骨架屏按区块定义，SSR 首屏不出现；状态优先级"错误 > 空 > 骨架 > 内容"，区块级互不影响。空态占位图用纯 CSS/SVG 线稿，不新增图片资源。
  - 查询入口口径：阶段 7 只提供 IA.md §3.3 的查询函数与 GET API（`getSiteConfig`、`listLatestDiaries`、`listPublishedDiaries`、`getPublishedDiaryBySlug`、`listCheckinBoard`、`listPublishedResources`、`listPublishedWorks`），页面不直接拼 SQL。
- **原因**：把每一张表锁死在唯一读取点，避免阶段 7 到处重复查询与口径漂移；导航路径不落库，保证 D-005"只改常量"的迁移承诺仍然成立。
- **影响范围**：阶段 6 路由与导航组件、阶段 7 查询函数与 API、阶段 8 状态组件、阶段 10–13 页面装配；不改变 DATABASE.md 表结构（仅种子示例的 `nav.items[].to` 在阶段 7 可移除）。
- **遗留**：DATABASE.md §2 site_config 示例中 `nav.items` 的 `to` 字段与本文"只存 key/label"口径不一致，按本文执行并留待阶段 7 清理示例。

### D-010 · 视觉方向定稿：平铺暖白纸感、主题 token 体系与「换主题 ≤ 2 文件」硬门槛（阶段 4 新增）

- **内容**：视觉方向写入 [docs/VISUAL.md](./VISUAL.md)（v1.0），阶段 5 设计系统与阶段 8 组件库据此细化。要点：
  - 视觉定位锁定：整站平铺纸感（清爽、留白、低饱和、学术但不高冷），3D 翻页只做生活记录列表页日记区的局部彩蛋，其余页面/区块一律平铺；关键词落成可判断项（饱和度 ≤ 35%、强调色面积 ≤ 单屏 5%、正文行宽 ≤ 68ch、不使用纯黑纯白、非彩蛋区块无 3D 变换）。
  - 文件命名：阶段路线图原写 `docs/VISUAL_DIRECTION.md`，按阶段 4 指令改用 `docs/VISUAL.md`，不再另建文件。
  - Token 体系：颜色（`--color-paper/surface/surface-muted/ink/ink-soft/ink-faint/accent/accent-soft/border/border-strong/danger/skeleton`，RGB 三元组存 CSS 变量，Tailwind 用 `rgb(var(--x) / <alpha-value>)` 消费）、字体（`--font-serif/sans/latin/mono`，系统字体栈，不引 CDN 字体）、字号 7 档（display/h1/h2/h3/body/small/caption，最小 12px）、圆角 4 档（sm/md/lg/pill，最大 16px）、间距 4px 基准 11 档、阴影 5 档（暖色投影 + 双层焦点环 `--shadow-focus`）、纸纹理 3 个不透明度 token、3D 彩蛋 4 个 `--book-*` token（只允许阶段 9 书本组件消费）。
  - **硬门槛（核心）**：换整套主题只允许改 `assets/css/tokens.css` 与 `tailwind.config.ts` 两个文件；任何需要逐组件改色的方案判为不合格。保证机制：单一原始值定义点、Tailwind 只做 var 映射、组件只用语义类名、禁用任意值工具类、阶段 17 用 grep 检查组件目录零命中十六进制/裸 rgb/像素字面量/裸 box-shadow（`tokens.css` 与 `tailwind.config` 除外）。
  - 改动成本表（VISUAL.md §4.2）逐项给出「要素 → 动哪些文件 → 成本」；改 3D 行为或布局属组件改动，不属换主题。
  - 纸感纯 CSS 实现：纸底色 + repeating-linear-gradient 纤维横纹 + 内联 data URI SVG feTurbulence 颗粒噪点 + 可选四角微压暗 + 1px 细边框；不新增图片资源、不引依赖、不用 backdrop-filter。
  - 参考方向 5 个（手帐纸页 / 日式文库本排版 / 学术预印本封面 / 朴素个人站 / 图书馆旧书摊），综合取法：R1 纸底 + R2 留白行宽 + R3 层级 + R4 朴素导航 + R5 贴纸感与赭石强调。
  - 空状态占位沿用 IA.md §5 的 CSS/内联 SVG 线稿，不新增图片资源。
- **原因**：项目可改性策略要求换主题成本可控；把颜色/字体/圆角/间距/阴影全部收进 token 并由单一映射层暴露给组件，才能让「只改两个文件」不靠自觉而是靠结构成立。
- **影响范围**：阶段 5 `assets/css/tokens.css` 与 `tailwind.config`、阶段 6 骨架、阶段 8 组件库、阶段 9 书本组件、阶段 17 验收新增一条 grep 硬性检查项。
- **遗留**：阶段 5 需定下各 token 定值并复验对比度下限（ink/paper ≥ 10:1，ink-soft 与 accent 对 paper ≥ 4.5:1）；若阶段 5 决定自托管或外链字体需先经用户确认（属新增依赖）。

### D-011 · 设计系统定稿：token 定值、对比度复验与类名规范（阶段 5 新增）

- **内容**：设计系统写入 [docs/DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)（v1.0），阶段 6 骨架与阶段 8 组件库照此执行。要点：
  - 颜色 13 个（在 D-010 的 12 个基础上新增 `--color-accent-hover`），定值 RGB 三元组：paper 248 244 236、surface 252 250 245、surface-muted 240 235 225、ink 38 32 27、ink-soft 94 84 72、ink-faint 110 100 88、accent 147 80 46、accent-hover 120 64 36、accent-soft 240 225 212、border 222 214 200、border-strong 146 134 116、danger 138 62 50、skeleton 232 226 214。
  - 对比度复验（WCAG 2.1 公式实测）：ink/paper **14.67:1**、ink-soft/paper **6.75:1**、accent/paper **5.59:1**，三项硬指标全部达标。相对 VISUAL.md 初值调深 4 处并留记录：ink-soft #6E6458→#5E5448（5.28→6.75），ink-faint #968C80→#6E6458（3.01→5.28），accent #A85C36→#93502E（4.51→5.59），border-strong #C4BAAA→#928674（1.75→3.25）。使用规则：accent 底上只用 surface 文字（5.87:1），ink/accent 仅 2.63:1 禁用；border 为装饰线不得作为唯一语义边界；danger 底只用 surface 文字（7.15:1）。
  - 字体 4 系统栈不引 Web Font；字号 7 档移动/桌面两档成对行高（display 36/48·1.15、h1 28/36·1.2、h2 22/26·1.3、h3 18/20·1.35、body 16/17·1.75、small 14·1.6、caption 12·1.5），桌面档在 tokens.css 的 `@media (min-width: 1024px)` 统一改写；圆角 3/6/12/9999px；间距 4px 基准 11 档；容器 1120px、行宽 68ch；阴影 sm/md/lg/focus（暖色基色 60 45 30）；纸纹理 grain .035 / fiber .025 / vignette .02；3D `--book-*` 仅阶段 9 `Book*` 组件消费。
  - 排版节奏：正文 `max-w-prose`（68ch）左对齐；标题层级 h1→h2→h3 不跳级；段间距 16px、区块间距移动 32px / 桌面 40px、列表项 8px、卡片内边距 16/24px、触摸目标最小 44px（`--size-touch: 44px`，`min-h-touch`/`min-w-touch`）。
  - 栅格与断点：断点仅 sm 640 / md 768 / lg 1024 / xl 1280（不设 2xl）；列数 4/8/12/12，gutter 16/24/24/32px，页边距 24/32/48/48px，内容区最大 1120px 居中。
  - 组件命名：`App*` 布局壳、`Base*` 基础原语、`Empty*/Error*/Skeleton*` 状态反馈、领域前缀 `Diary*/Checkin*/Resource*/Work*/Home*`、`Book*` 3D 彩蛋、`use*` composable；语义类名规则详设计系统 §5（只用 token 档位、禁任意值类、禁裸色值与像素字面量、当前导航用逻辑切语义类而非 arbitrary 变体）。阶段 17 检查项：`pages/ layouts/ components/` 下 grep 十六进制色值 / rgb( / hsl( / 任意值尺寸与颜色 / `box-shadow:` / `style="` 命中数须为 0（阶段 9 书本组件写角度变量的 `style` 为唯一白名单）。
  - 组件清单 34 项（布局壳 4、`Base*` 原语 10、状态反馈 7、业务区 12、`BookViewer` 1），props 原则：纯展示不取数、不接受原始色值/像素值 props。
  - 映射规格：`assets/css/tokens.css`（只含 `:root` 变量、桌面媒体查询、body 纸纹规则；顺序颜色→字体→字号/行高→圆角→间距→尺寸→阴影→纹理→3D）与 `tailwind.config.ts`（不写原始值，颜色 `rgb(var(--color-x) / <alpha-value>)`；`screens`/`spacing`/`colors`/`fontFamily`/`fontWeight`/`fontSize`/`borderRadius`/`boxShadow` **整体替换**为 token 档位，不保留 Tailwind 默认档，避免 `p-7`、`rounded-xl`、`text-2xl`、`2xl:`；`extend` 只放 `maxWidth`/`minWidth`/`minHeight`/`width` 命名尺寸）。
- **原因**：把 VISUAL.md 的建议范围收成唯一确定值并先算清对比度，避免阶段 6/8 各自取值返工；用整体替换从配置源头挡住非 token 档位。
- **影响范围**：阶段 6 建 `assets/css/tokens.css`、`tailwind.config.ts` 并做「只改 tokens.css 换主题」试改验证；阶段 8 组件库命名与类名；阶段 9 `--book-*` 消费者限定；阶段 17 grep 验收。
- **遗留**：Tailwind 的任意值工具类（`bg-[#…]`、`p-[13px]`）没有配置开关可关闭，本轮不新增 stylelint/eslint 依赖，靠命名规范 + 阶段 17 grep 拦截。

### D-012 · 阶段 6 工程骨架落地记录（阶段 6 新增）

- **内容**：首个工程阶段，建起可本地运行的 Nuxt 3 骨架并把设计系统落到配置文件。要点：
  - 工程文件：`package.json`（type module；devDependencies 仅 nuxt ^3.21.11、@nuxtjs/tailwindcss ^6.14.0、tailwindcss ^3.4.19）、`nuxt.config.ts`（modules [@nuxtjs/tailwindcss]、css [~/assets/css/tokens.css]、tailwindcss.configPath 'tailwind.config.ts'；`nitro.preset = 'cloudflare_module'` 只在 `NODE_ENV === 'production'` 时生效，本地 dev 走默认 Node preset）、`tsconfig.json`（extends ./.nuxt/tsconfig.json）、`app.vue`（`<NuxtLayout><NuxtPage /></NuxtLayout>`）、`wrangler.toml`（name zelm-postgraduate-study-room、main .output/server/index.mjs、compatibility_date 2025-07-15、compatibility_flags ["nodejs_compat"]、[assets] directory .output/public binding ASSETS、d1_databases binding "DB" / database_name "zelm-study-room" / database_id "REPLACE_WITH_D1_DATABASE_ID" 占位待填）。
  - 样式落地：`assets/css/tokens.css` 按 DESIGN_SYSTEM §8.1 落齐 13 色/4 字体栈/7 字号+行高/4 圆角/11 间距/4 尺寸/4 阴影/纹理/3D，加桌面档 `@media (min-width:1024px)`、body 纸纹（纸底 + 径向压暗 + repeating-linear-gradient 纤维）与 `body::before` 内联 data URI SVG feTurbulence 噪点（fixed、pointer-events:none）、`.tabular` 工具类；`tailwind.config.ts` 按 §8.2 **整体替换** screens/spacing/colors/fontFamily/fontWeight/fontSize/borderRadius/boxShadow，extend 只放 maxWidth(content/prose)、minWidth/minHeight(touch)、width(empty-art)。
  - 路由与导航：`constants/routes.ts` 导出 ROUTE_PREFIX、ASSET_BASE、ROUTES（home/life/lifeDetail/resources/works/graduate=null）、diaryDetailPath、resolveAssetPath；`constants/nav.ts` 导出 toNavItems（只取 key/label，忽略 to，未知 key 与空 label 跳过，空结果回退默认五项）与 isNavActive（首页精确、生活记录精确或前缀、资料库/作品精确、研究生恒 false）。
  - 布局壳：`layouts/default.vue`（skip-link 跳到 #main-content、AppHeader、main#main-content、AppFooter）；`AppHeader` sticky + 站点名 + nav aria-label="主导航" + AppNavItem；`AppNavItem` 有 path 用 NuxtLink（当前页 aria-current="page" + text-accent，否则 text-ink-soft hover:text-ink），path===null 用 `<button type="button">` 触发 hint；`GraduateHint` `<p role="status">` 文案「研究生专区建设中，敬请期待」，Esc 关闭；`AppFooter` footer.note + © {year} site.title；`BaseContainer` 统一容器宽度。
  - 状态壳：`EmptyState.vue`（variant sheet/checklist/calendar/frame 内联 SVG 线稿，112 尺寸 w-empty-art，无重试按钮）、`ErrorState.vue`（role=alert，variant block/page，默认文案 E-1/E-2，重新加载按钮点击 window.location.reload()）。
  - 页面空骨架：`pages/index.vue`（Hero 标题读 config['home.hero.title'] + 最新日记空态 H-1）、`pages/study-room/life/index.vue`（日记 L-1 + 每日打卡 L-2）、`pages/study-room/resources/index.vue`（L-4）、`pages/study-room/works/index.vue`（L-6）；未建 /graduate 页面（访问 404）。
  - 本阶段取数占位：`fixtures/site-config.ts`（SITE_CONFIG_FIXTURE，含 nav.items 五项及遗留 to 字段）+ `composables/useSiteConfig.ts`（useState('site-config')），阶段 7 换成 getSiteConfig 接库。
- **验证结论**：
  - `npx nuxt prepare` exit 0；`npx nuxt dev --port 3010` 启动成功（Nuxt 3.21.11 / Nitro 2.14.0 / Vite 7.3.8 / Vue 3.5.48），首页与 /study-room/life|resources|works SSR 均 200，/graduate 404；无编译错误。
  - 浏览器实测：导航 5 项渲染正确，首页 `aria-current="page"` 在首页链接；点「研究生」按钮后 URL 仍为 `/`，DOM 出现 `role="status"`「研究生专区建设中，敬请期待」，焦点留在按钮；页脚渲染 footer.note 与版权行。
  - 换主题试改：仅改 `assets/css/tokens.css` 第 10 行 `--color-accent: 147 80 46;` → `42 96 152;` 后浏览器计算样式 accent 变量与当前导航链接色由 rgb(147,80,46) 变 rgb(42,96,152)，纸底不变；恢复原值后复验回 rgb(147,80,46)，未改其他任何文件。
  - 本地建表：`wrangler d1 execute DB --local --file migrations/0000_init.sql` 10 条语句成功；sqlite_master 显示六表 + 八索引齐全（另有 `_cf_METADATA` 为 wrangler 系统表），pragma_table_info 列数合计 38（site_config 6、checkin_items 4、diaries 8、checkins 6、resources 7、works 7），与 DATABASE.md 一致。因用 execute --file，本地未建 d1_migrations 表；阶段 7 接迁移流程时改用 `wrangler d1 migrations apply DB --local`（或补建迁移记录）。
  - DESIGN_SYSTEM §5.3 grep 自检：pages/ layouts/ components/ app.vue 共 13 个文件，十六进制色值、rgb(/rgba(/hsl(、任意值尺寸/颜色、box-shadow:、style=" 命中均为 0；p-7、p-9、rounded-xl、text-2xl、text-lg、text-sm、text-xs、font-black、bg-gray 等默认档类名为 0。
  - 未能验证：`wrangler dev` 跑构建后的 Worker 与真实 D1 远程绑定仍 pending（P-001、P-002、P-003、P-004 保持 pending，等阶段 7 接数据与阶段 16 部署）。
- **原因**：先把可运行骨架、token 唯一来源与空/错误态壳钉死，后续阶段只做业务页面与数据接入，不再动样式源头。
- **影响范围**：阶段 7 把 useSiteConfig 换成 getSiteConfig 并新增 `migrations apply` 流程与 seeds；阶段 8 组件库按命名规范补 Base*/Skeleton*/业务组件；阶段 16 部署时填 wrangler.toml 的真实 database_id 并跑 P-004。
- **遗留**：① npm 安装使用 npmmirror 镜像（官方源在本机极慢），未写入项目配置；② `wrangler.toml` database_id 仍为占位；③ 本地 d1 当前是 execute 建表，未建 d1_migrations 表；④ D-011 的任意值类检查仍靠阶段 17 grep。

### D-013 · 阶段 7 数据接入落地记录（阶段 7 新增）

- **内容**：工程从 fixture 接到真实 D1，查询层、GET API、布局配置读取与只读验证全部落地。要点：
  - 本地 D1 查询验证方案（固化）：`nuxt.config.ts` 无条件设置 `nitro.preset = 'cloudflare_module'`；Nitro 2.14.0 在 dev 模式按别名自动解析为 `cloudflare-dev` 模拟预设（启动打印 `Using \`cloudflare-dev\` emulation in development mode.`），通过 wrangler `getPlatformProxy` 读取 `wrangler.toml` 并把 `{ request, env, context }` 注入 `event.context.cloudflare`，persist 目录 `.wrangler/state/v3`；生产 build 仍走真正的 `cloudflare-module`，worker 入口同样挂载 `event.context.cloudflare.env.DB`。两条路径都已在 `event.context.cloudflare.env.DB` 读到 D1。
  - wrangler 解析：cloudflare-dev 的 dev.mjs 用 `resolveModulePath('wrangler', { from: nodeModulesDirs })` 查找（node_modules 内无则仅 warn，不注入 binding）。本机不改 `package.json`（不新增依赖），把全局 wrangler 4.123.0（`C:\Users\17632.YU-7\AppData\Roaming\npm\node_modules\wrangler`）以目录联接 `node_modules/wrangler` 提供解析；新机器/CI 阶段 16 部署前再评估安装 wrangler。
  - 启动命令：建库 `wrangler d1 migrations apply DB --local`；种子 `wrangler d1 execute DB --local --file seeds/seed.sql`（不进 migrations，重复执行前先迁移到全新本地库）；本地开发 `npm run dev`（Nuxt dev + cloudflare-dev 模拟，端口默认/--port 3010）；生产产物本地验证 `$env:NODE_ENV='production'; npx nuxt build; npx wrangler dev --port 8787`。
  - 迁移与种子：清掉阶段 6 用 execute 建的旧库后用 `migrations apply` 重建，`d1_migrations` 有 1 条 `0000_init.sql` 记录；`seeds/seed.sql` 六表计数 site_config 10、checkin_items 3、diaries 5（1 草稿 slug `2026-12-20-draft-entry`）、checkins 13（覆盖 2026-12-12~12-19，共 8 个日期）、resources 5（1 草稿）、works 4（1 草稿）；`nav.items` 只含 key/label（`to` 字段已删）。
  - 查询模块 `queries/`（只读，函数第一参数显式注入 `db: D1DatabaseLike`，便于单测/换适配器）：`getSiteConfig`、`getHomeDiaries(db, limit=2)`（摘要 60 字）、`getDiaries`（摘要 80 字）、`getDiaryBySlug`（`WHERE published = 1 AND slug = ?`，未命中返回 null）、`getCheckinItems`、`getRecentCheckinDates`（DISTINCT date DESC LIMIT 7）、`getCheckins(db, dates)`（参数占位 IN + JOIN）、`listCheckinBoard` → `{ dates, items, records }`、`getResources(db, subject?)`（subject 白名单，非法视为未筛选）、`getWorks`；摘要截断在查询后处理（`queries/excerpt.ts` 去 Markdown 后截断）；`queries/index.ts` 同时导出 IA 命名别名（`listLatestDiaries` / `listPublishedDiaries` / `getPublishedDiaryBySlug` / `listPublishedResources` / `listPublishedWorks`）；返回对象均不含 `published` / `note`。
  - 类型与默认值：`types/content.ts` 定义内容模型与最小 D1 结构类型（不引入 @cloudflare/workers-types）；`constants/site-config.ts` 提供 `DEFAULT_SITE_CONFIG` / `DEFAULT_SUBJECTS` / `DEFAULT_MOODS` 作为缺键兜底。
  - GET API：`server/api/site-config.get.ts`、`diaries.get.ts`（无参 → 列表 80 字；`?limit=N` → 首页 60 字，N 非正整数 400）、`diaries/[slug].get.ts`（未命中/草稿统一 404）、`checkins.get.ts`（完整 board）、`checkin-items.get.ts`、`resources.get.ts`（`?subject=` 白名单）、`works.get.ts`；`server/utils/db.ts` 的 `getDb(event)` 只从 `event.context.cloudflare.env.DB` 取 binding，缺失抛 500；`server/middleware/api-readonly.ts` 对 `/api/**` 非 GET/HEAD 统一返回 405 + `Allow: GET`。
  - 接线：`composables/useSiteConfig.ts` 改为 `useAsyncData<SiteConfig>('site-config', () => useRequestFetch()('/api/site-config'), { default: () => DEFAULT_SITE_CONFIG })`，SSR 首屏经 Nitro 内部请求取数进入 SSR payload，客户端复用同一 key 不重复请求，接口失败回退默认配置；布局壳 AppHeader/AppFooter 继续经该 composable 读真数据，`to` 忽略逻辑与研究生按钮就地提示不变；删除 `fixtures/site-config.ts` 与空 `fixtures/` 目录。
- **验证结论**（nuxt dev 3010 与 NODE_ENV=production build + wrangler dev 8787 均执行）：
  - 迁移/种子：`migrations apply DB --local` 成功、`d1_migrations` 含 `0000_init.sql`、再跑提示 No migrations to apply；`migrations list` 无待应用；六表计数如上。
  - API（wrangler dev）：站点与三页 SSR 200、`/graduate` 404；`/api/site-config` 200；`/api/diaries` 4 条且不含草稿；`/api/diaries?limit=2` 2 条（首条摘要 61 含省略号、次条 60 字口径）；草稿 slug 与已发布 slug 均 404（后者因 slug 核实为 `2026-12-18-vocab-sentences` 时 200）；`/api/checkins` dates 7（2026-12-19 → 2026-12-13，截掉 2026-12-12）、items 3、records 12；`/api/checkin-items` 3 项；`/api/resources` 4 条（不含草稿）、`?subject=math` 1 条、`?subject=bogus` 4 条（按未筛选）；`/api/works` 3 条（不含草稿）；`?limit=abc` 400。
  - 只读：POST/PUT/DELETE/PATCH `/api/*` 均 405 且响应头 `allow: GET`；未知 /api 路径 GET 404；queries/ 内 INSERT/UPDATE/DELETE/DROP/ALTER/CREATE/REPLACE grep 命中 0；server/api 仅 `*.get.ts`；`.output/public` 全部 js/json/html grep `database_id|REPLACE_WITH_D1|cloudflare:workers|event.context.cloudflare|zelm-study-room` 命中 0；渲染出的首页 HTML 不含 database_id / REPLACE_WITH / cloudflare.env / DB 字样，含真数据「页脚文案占位」；SSR payload 含配置数据。
  - 浏览器（wrangler dev 首页）：主导航 5 项（首页/生活记录/资料库/作品链接 + 研究生按钮），首页高亮；点击研究生按钮 URL 不变、出现 role=status「研究生专区建设中，敬请期待」。
  - 空/草稿验证：临时 `UPDATE ... SET published=0` 后 `/api/diaries`、`/api/resources`、`/api/works` 返回 `[]`，已发布 slug 详情 404；随后恢复（diaries 4 / works 3 / resources 4）。
  - `npx nuxt prepare` exit 0；`NODE_ENV=production npx nuxt build` 成功（Nitro 输出 .output，含 routes/api/* 与 renderer）；wrangler dev 有 unenv 的 ignored-bare-import 警告但服务正常响应。
- **原因**：D-003 要求 binding 只在服务端、页面不直接碰 D1；用 Nitro 官方 cloudflare-dev 模拟（而非额外引入 wrangler 依赖或另起一套查询层）使本地 dev 与生产 Worker 访问路径一致，查询函数显式注入 db 又保留了将来到 Supabase 只换 adapter 的空间。
- **影响范围**：阶段 8 组件库按 queries API 返回类型消费；阶段 10–13 页面用 `useAsyncData` / GET API 装配；阶段 16 部署需确认 wrangler 安装方式并填真实 database_id。
- **遗留**：① wrangler 通过 `node_modules/wrangler` 目录联接指向本机全局安装，package.json 未列 wrangler；② `wrangler.toml` database_id 仍为占位；③ 未新建 `public/images/`，P-003 仍 pending；④ 种子重复执行会主键冲突（按全新本地库设计）；⑤ Nuxt dev 日志中 cloudflare-dev 的 vite optimize deps 首次构建约 80s。

### D-014 · 阶段 8 组件库落地记录（纯展示组件、状态文案单一来源、不取数不接 binding）

- **内容**：在 `components/` 补齐 DESIGN_SYSTEM §7 清单（除 BookViewer）共 38 个组件：
  - `Base*`：BaseContainer、BaseSection、BaseProse、BaseButton、BaseLink、BaseCard、BaseTag、BaseHeading、BaseDivider、BaseIcon（14 个图标名，内联 SVG 24 viewBox、1.5 描边、currentColor）。
  - 状态：EmptyState（preset H-1/L-1~L-6/D-1 或逐项传参；CSS/SVG 线稿 5 种变体 sheet/checklist/calendar/frame/missing，不显示重试按钮）、ErrorState（preset E-1/E-2；`@retry` 监听时 emit，否则整页刷新；role=alert）、SkeletonBlock / SkeletonDiaryList / SkeletonCheckinBoard / SkeletonResourceList / SkeletonWorkGrid / SkeletonDiaryDetail / SkeletonCard（aria-busy=true + 装饰 aria-hidden）。
  - 业务展示：HomeHero、HomeEntryGrid（研究生为提示按钮，emit graduate-hint）、LatestDiaries（有数据才显示「查看全部日记」）、DiaryMeta、DiaryCard、DiaryListView、DiaryDetail、CheckinBoard（真实 `<table>`，移动端容器内 overflow-x-auto）、CheckinOverview、CheckinDuration、SubjectFilter、ResourceList、WorkCard、WorkGrid、WorkDetail。
  - 新增 `constants/states.ts`：EMPTY_STATE_PRESETS / ERROR_STATE_PRESETS 作为 IA §5 文案的单一来源；`constants/routes.ts` 增 `resolveContentUrl`（http(s) 原样，其余拼 ASSET_BASE + '/' + 去前导斜杠，供 resources.url）。
- **原因**：任务书要求组件只展示不取数，取数在阶段 10–13 页面层；props 统一用 `types/content.ts` 类型；空/错/骨架由页面按区块状态选择，组件不自行判断空数据（CheckinBoard 在无 items/dates 时不渲染，由页面放 L-2/L-3）；SubjectFilter 仅渲染 NuxtLink（`{ path: ROUTES.resources, query }`，全部项不带 query），选中态逻辑与 `aria-current="true"` 由页面传入 current 决定。
- **影响范围**：阶段 9（BookViewer 可复用 DiaryListView 作为降级）、阶段 10–13 页面装配、阶段 14–15 细化、阶段 17 grep 验收。
- **遗留**：① 组件只用 Tailwind token 档位类，spacing 整体替换后禁止 w-24/h-32 等缺档；② 工具链无 vue-tsc，`npx nuxt prepare` 与 dev 编译通过作为类型校验；③ 临时预览页与备份已删除，pages/ 未改。

### D-015 · 阶段 9 3D 书本彩蛋组件定稿（BookViewer + BookPage）

- **组件**：
  - `components/BookViewer.vue`：props `kind: 'diary' | 'work'`、`items: (DiarySummary | WorkItem)[]`、`moods?: MoodOption[]`、`headingLevel?: 2 | 3`、`label?: string`（默认 '内容'）。唯一消费 `--book-*` 的组件；不取数、不碰 DB、不接页面路由。
  - `components/BookPage.vue`：单页内容渲染（日记：h3 标题 + DiaryMeta + 摘要正文 + 「阅读全文」→ diaryDetailPath；作品：h3 标题 + 描述 + tags）；不消费任何 `--book-*`，只用阶段 8 语义组件与 token 类。
- **开启条件（三重叠加，缺一即降级）**：
  - 组合媒体查询 `(prefers-reduced-motion: no-preference) and (pointer: fine) and (hover: hover)`。
  - JS：`onMounted` 里 `window.matchMedia(QUERY)`，监听 `change` 实时升降级；`onBeforeUnmount` 移除监听并清定时器。
  - CSS：`.book-spread { perspective } / .book-leaf { transition }` 写在同一组合 `@media` 内，作为第二道兜底；`@media (prefers-reduced-motion: reduce)` 下 `.book-leaf` 强制 `transition: none; transform: none`。
- **SSR / hydration**：`enhanced = ref(false)`，SSR 首屏与 hydration 首帧都渲染 `.book-fallback`（`DiaryListView` / `WorkGrid`），`onMounted` 后才升级为 3D —— 无 mismatch、无控制台报错。
- **降级路径**：`kind === 'diary'` → `DiaryListView`（diaries/moods/headingLevel）；否则 `WorkGrid`（works/headingLevel）。无 3D、无翻页，内容完整，语义与普通列表一致。
- **翻页交互**：点击书角（右下/左下两个 44px 按钮，`aria-label` 含目标页标题）、上一页/下一页按钮、页码点、键盘 ←/→/Home/End（容器 `tabindex="0"`、`role="group"`、`aria-roledescription="书本翻页"`、`aria-label` 含「第 x 页，共 n 页」）。当前页页片 `z-30` 且无 `aria-hidden`/`inert`，其余页片 `aria-hidden="true"` + `inert`；`aria-live="polite"` 输出「第 x / n 页 · 标题」；页码点当前页 `aria-current="page"`；页脚可见页码 `.book-page-no`。过渡结束清理 `turning`（`transitionend` propertyName=transform），兜底定时器时长从 `--book-duration` token 运行时读取，不写死。
- **角度变量白名单**：唯一内联样式 `:style="index < current ? { '--book-page-rotate': '-180deg' } : undefined"`（已翻页片 -180°，未翻页片由 token 默认 0deg），对应 DESIGN_SYSTEM §5.3 的 `style="` 白名单例外，仅 BookViewer 一处。
- **tokens.css 增补（--book-* 组扩至 12 个，仍为局部彩蛋专用）**：`--book-page-border`（rgb(var(--color-border))）、`--book-thickness: 6px`、`--book-shadow: 0 8px 24px rgb(60 45 30 / 0.12)`、`--book-ink`/`--book-ink-soft`/`--book-ink-faint`（借用全站 ink 三元组，只由 Book* 颜色规则消费）、`--book-dot-bg`、`--book-dot-active`；另新增工具类 `.book-shadow { box-shadow: var(--book-shadow) } `（tokens.css 内落盘，组件不写 `box-shadow:` 字面量，§5.3 grep 保持 0）。`--book-perspective: 1400px`、`--book-page-rotate: 0deg`、`--book-duration: 560ms`、`--book-ease: cubic-bezier(0.25, 0.1, 0.25, 1)`、`--book-page-bg`、`--book-cover-bg` 维持阶段 5 定值。组件内颜色/阴影/角度/时长不引用任何 `--color-*`、`--shadow-*` 全站颜色阴影 token（仅版面类使用 `--radius-*`、`--space-*`、`--size-touch` 通用 token）。
- **位置约束**：本阶段不挂任何页面（挂载由阶段 10–13 决定）；临时验证页 `pages/__book_preview.vue` 已删。
- **验证记录**：`npx nuxt prepare` exit 0；dev（端口 3013）`/__book_preview` SSR 200，HTML 首屏为 `.book-fallback`；浏览器 hydration 后 `.book-root` 出现、3 页片、`--book-perspective=1400px`、transition `transform 0.56s cubic-bezier(...)`；点下一页 → 第 2 页高亮、上一页 aria-current 切换、已翻页片 `rotateY(-180°)` 且 `aria-hidden`/`inert`；键盘 ← → End 与书角按钮翻页正常，末页下一页按钮 disabled；works 预览 2 页正常；hydration 报错 0。降级：无头 Edge 模拟 `prefers-reduced-motion: reduce` → `fallback=true, root=false`，3 张 `DiaryCard` 完整；模拟触屏（`pointer: coarse`、`hover: none`）→ 同样走静态列表 3 张卡片。无 JS 场景即 SSR 首屏 `.book-fallback`（`<li>` 列表完整）。§5.3 grep：hex/rgb(/hsl(/任意值尺寸颜色/box-shadow: 全 0；`style="` 命中 1 处（BookViewer 角度变量，白名单）；非 Book* 组件 `--book-*` 命中 0。
- **遗留**：① 无 vue-tsc，类型靠 prepare + dev 编译；② 书本仅双页对开布局（aspect-ratio 5/3），窄屏不启用 3D；③ 页码点 12px 视觉但按钮为 44px 触摸目标在 3D 模式下非必要（3D 只在 pointer: fine 启用）；④ BookViewer 的 props 中 items 为联合类型，页面传入时需保证 kind 与元素类型一致；⑤ 未挂页面，实际视觉效果待阶段 11 装配复核。

### D-016 · 阶段 10 首页装配（数据流、状态机、文案映射）

- **数据流**：首页不直接触碰 D1，全部走阶段 7 接口与布局层共享配置。
  - `useSiteConfig()`（布局层已读取，同一 key 共享，不重复请求）→ `site.title`/`home.hero.title`/`home.hero.subtitle`/`home.hero.note`/`site.slogan`/`moods`。
  - `useAsyncData<DiarySummary[]>('home-diaries', () => requestFetch('/api/diaries', { query: { limit: 2 } }), { default: () => [] })`；**仅服务端 `if (import.meta.server) await asyncData`**，客户端导航不阻塞渲染，`pending` 期间由骨架屏接管（IA §5.2：SSR 首屏不出现骨架屏）。`useRequestFetch()` 保证 SSR 走内部请求、浏览器产物不含 DB binding。
- **状态机**（IA §5.4 错误 > 空 > 骨架 > 内容）：
  - `error` → `ErrorState preset="E-1"`（`@retry` 先清 `error.value` 再 `refresh()`，只重取本区块，不刷新整页）。
  - 请求非 pending 且列表为空 → `EmptyState preset="H-1"`（「还没有日记 / 新的记录出现后会显示在这里。」sheet 线稿）。
  - `pending` → `role="status" aria-busy="true"` + `sr-only` 「加载中」 + 2 张 `SkeletonCard(:media="false", :rows="2")`（对应 IA §5.2 首页两行：标题条 + 日期短条 + 2 行摘要条）。
  - 否则 → `LatestDiaries(:diaries, :moods="config['moods']")`（2 张 `DiaryCard`，h3 级别，摘要 60 字来自 `getHomeDiaries`，含「查看全部日记」→ `ROUTES.life`）。
- **Hero 文案映射**：`title = home.hero.title || site.title`；`subtitle = home.hero.subtitle || site.slogan`；`note = home.hero.note || (slogan && slogan !== subtitle ? slogan : '')`；`HomeHero` 对空 subtitle/note 自带 `v-if` 隐藏，不显示空行。页面标题 `useHead` 用 `首页 · {site.title}`。
- **研究生入口**：首页 `HomeEntryGrid @graduate-hint` → `hintVisible = !hintVisible` → `<GraduateHint v-model:visible>` 就地 `role="status"` 提示，无弹窗/无跳转，Esc 关闭，按钮语义保持 `button`；与页头 `AppHeader` 的提示互相独立（各自状态）。
- **不挂 BookViewer**：首页核心是入口引导 + 2 条摘要，书本 3D 翻页属生活记录页主彩蛋（BRIEF §4.2）；两页以内挂出会产生「同一彩蛋每页最多一处外再增一处且对象不符」的语义漂移，且 2 页书本对首页过重。本轮跳过，阶段 11 生活记录页装配。
- **可访问性**：h1 Hero 唯一、h2 「最新日记」、h3 日记标题（不跳级，`BaseHeading` 语义标签）；入口区 `<section aria-label="快速入口">`；`<article>` 卡片；导航 `aria-current="page"` 只在首页项；焦点 `focus-visible:shadow-focus`（验证 computed shadow 含 accent 4px 环）。
- **响应式**：`BaseContainer` 1120px + `px-6 md:px-8 lg:px-12`；`HomeEntryGrid` 1/2/4 列（375/768/1024+ 实测 1/2/4 列，无横向溢出）；`max-w-prose` 68ch 摘要与副标题。
- **grep 验证**：§5.3 在 `pages/ layouts/ components/` 下 7 条正则全 0 命中；`pages/index.vue` 无硬编码站点/日记文案（grep 占位标题/真实标题均 0）。
- **验证**（本地 dev 3014，cloudflare-dev + 本地 D1）：
  - SSR 200，HTML 含 h1 主标题、2 篇已发布日记、`aria-current="page"` 首页；无 hydration 报错（仅既有 Vue Router warn：`/study-room/life/:slug` 详情页阶段 11 建）。
  - 状态直达验证：CDP 断掉 `/api/diaries` → E-1 文案「内容暂时没有加载出来 / 请稍后刷新页面重试。/ 重新加载」，点重新加载恢复 2 篇；客户端导航 + API 延迟 → `aria-busy` + 10 个 pulse 块 + 「加载中」sr-only，恢复后显示 2 篇；临时 `published=0` 全表 → H-1 空态 + 线稿 SVG，恢复 `published=1 WHERE id IN (1,2,3,4)` 后回到 2 篇。
  - 研究生按钮点击后 URL 仍 `/`、出现「研究生专区建设中，敬请期待」，Esc 关闭；375/768/1024/1280/1440 五档实测列数 1/2/4/4/4、容器 1120px、padding 24/32/48/48、无水平溢出；console error 0。
- **遗留**：① 详情页未建，首页日记卡链接触发 Vue Router warn（阶段 11 建 `/study-room/life/[slug].vue` 后消失）；② 摘要与卡片间距/移动端导航换行沿用阶段 8 组件现状，阶段 14 细化；③ P-003 / P-005 仍 pending；④ 真实文案待用户提供（当前 seed 占位）。

### D-017 · 阶段 11 生活记录页装配（列表/详情、区块独立三态、404 语义、BookViewer 挂载、ErrorState 修复）

- **页面**：`pages/study-room/life/index.vue`（列表）与 `pages/study-room/life/[slug].vue`（详情）。未新建业务组件、未写新查询/API、未引依赖、未生成图片。
- **列表数据流**：`useAsyncData<DiarySummary[]>('life-diaries', requestFetch('/api/diaries'))` + `useAsyncData<CheckinBoard>('life-checkins', requestFetch('/api/checkins'))`，`if (import.meta.server) await Promise.all([diariesAsync, checkinsAsync])`（SSR 首屏等待，客户端导航 pending 出骨架）。区块独立状态机（IA §5.4 错误 > 空 > 骨架 > 内容）：日记 E-1 / L-1 / SkeletonDiaryList / DiaryListView（摘要 80 字，moods 取 site_config）；打卡 E-1 / L-2（无 items）/ L-3（有 items 无 records）/ SkeletonCheckinBoard / CheckinOverview + CheckinBoard；任一区块错误或为空不影响另一区块。
- **详情数据流**：`useAsyncData('life-diary-' + slug, async () => { try { return { found: true, diary } } catch (e) { if (isNotFound(e)) return { found: false, diary: null }; throw e } })`（key 含 slug，`definePageMeta({ key: (route) => route.fullPath })` 随 slug 重挂载）；**用对象包裹未命中结果**——返回 null 会让 Nuxt 视为无缓存、客户端重取并闪一帧骨架（首版踩坑，出现 useAsyncData must return a value 警告 + hydration mismatch）；`isNotFound` 依次看 statusCode / status / response.status / data.statusCode === 404。SSR 未命中时 `setResponseStatus(event, 404)`，HTTP 404 + 页内 D-1 未命中态（保留导航与返回链接），草稿与不存在同处理（不区分）；其它错误走 E-1 + 只重取本区块。
- **详情装配**：DiaryDetail（面包屑 + h1 + 元信息 + BaseProse）→ BaseSection「书本翻页」(h2) → BookViewer kind="diary" :items="bookItems" :heading-level="3" label="日记"；bookItems 取已发布列表（缺本篇则 [diary, ...list]），列表接口失败时至少单页正文不阻塞。BookViewer 在 SSR/hydration 首帧渲染 `.book-fallback` 静态列表，onMounted 满足三重条件（no-preference + pointer: fine + hover: hover）才升级 `.book-root`；reduce / 触屏降级成 DiaryListView。
- **ErrorState 修复（跨页面收益）**：原实现用 `useAttrs().onRetry` 判断父级是否监听 @retry，但 `defineEmits` 声明的 retry 不会落在 attrs，导致页面传了 @retry 仍走 `window.location.reload()`（生活记录页首测发现：点重试触发整页刷新、SSR 内部请求绕过浏览器拦截）。改为 `getCurrentInstance().vnode.props.onRetry` 判断，有监听则 `emit('retry')`，否则才 reload。首页 E-1 重试同步变正确（仅重取区块）。
- **可访问性**：详情 h1=1（DiaryDetail 标题）；Skeleton/未命中/错误态下用 sr-only h1「生活记录」保持单 h1；列表页 h1 生活记录 → h2 日记 / 每日打卡 → h3 卡片标题；打卡表格真实 table + caption + th scope；课本翻页 h3 页标题；面包屑 aria-current；导航 aria-current="page"。
- **验证（本地 dev 端口 3015，cloudflare-dev + 本地 D1；Curl + 无头 Edge CDP 注入 API 故障）**：
## v9 决策（D-047，2026-12-25，已上线）

### D-047 · v9 统一交付：好友即会话 + 头像可点 + 隐私四开关 + 八选预设头像 + 全局隐藏滚动条 + 弹窗高度（Version ID `c17ad966-51cf-4981-9f80-c38398589332`，回滚点 v8 `3e7a7fab-c725-407c-94fc-2592b3e47842`）
- **好友即会话**：`queries/messages.ts` 的 `listConversations` 改为真实会话 ∪ 好友并集；无会话好友合成虚拟项（`id=-peerId`、`pair_key=pairKey(userId,peerId)`、`is_virtual=true`、`last_message=null`），有消息真实会话在前、无消息好友在后，同档按昵称排序；`ConversationItem` 虚拟项显示「还没有消息，打个招呼吧」；`pages/chat/index.vue` 的 `openConversation` 与 `?with=` 遇虚拟项先 `POST /api/conversations {peerUserId}` 建真实会话再切换/发送；黑名单好友不在 accepted 集合内自然不显示。
- **生活记录书**：`BookViewer.vue` 的跳转表单并入上一页/下一页控制条同一 flex（桌面端同一基线、移动端自然换行），删除 `onBookClick` 与点书页写文字整条链路（`emit('create')`、空页文案与 `.book-blank-hint`）；`createLabel/@create` prop 保留但书页不再可点写；`pages/study-room/life/index.vue` 在书上方放独立显式按钮「写第一篇」/「登录后写日记」。
- **滚动条隐藏**：`assets/css/tokens.css` 全局 `scrollbar-width:none; -ms-overflow-style:none` 与 `*::-webkit-scrollbar{display:none;width:0;height:0}`，不设 `overflow:hidden`（保留滚轮/触控/键盘滚动）。
- **头像可点**：`PostCard`、`PostCommentItem`、`ConversationItem`（头像在 button 外）、`pages/chat/index.vue`（搜索结果与聊天窗 peer）头像包 `AppSmartLink`，他人跳 `/u/:id`、自己跳 `ROUTES.me`；不产生 `<button>` 嵌套 `<a>`。
- **隐私四开关**：迁移 `0013_v9_privacy.sql` 给 `users` 加 `show_profile/show_diaries/show_resources/show_works` 四列（DEFAULT 1，CHECK 0/1）；`types/content.ts` 加 `UserPrivacy`；`queries/profiles.ts` `getPublicProfile` 返回 `privacy`（`show_profile=0` 时清空简介/签名/院校专业）并新增 `updateUserPrivacy`；新增 `GET/POST /api/me/privacy`（POST 校验布尔值）；`queries/publicFeed.ts` 与 `queries/{diaries,resources,works}.ts` 的 authorId / 详情路径按作者开关裁剪（开关 AND 原有 is_public/published 口径）；`pages/settings/index.vue` 新增隐私设置卡四开关即时保存；`pages/u/[userId].vue` 与 `ProfileHeader.vue` 显示「TA 将这部分设为不公开」。
- **八选预设头像**：`constants/profile.ts` 加 `AVATAR_PRESETS`（`/images/avatars/avatar-1..8.svg`）、`DEFAULT_AVATAR`、`isPresetAvatar`；新增 `server/utils/avatarPresets.ts` 与 `components/AvatarPicker.vue`（radiogroup + aria-checked）；注册弹窗挂载（`avatar_url` 随注册提交）、`register.post.ts` / `me/profile.post.ts` 白名单校验（非预设 422「头像需从八个预设中选择」）；settings 删除头像 URL 输入框与旧文案，改 AvatarPicker；seed 给现有用户补 `/images/avatars/avatar-1..4.svg`。
- **弹窗高度**：`AuthDialog.vue`、`ContentEditorDialog.vue` 内容区 `max-h-[calc(100vh-4rem)] overflow-y-auto`，遮罩维持 `items-center justify-center`。
- **本地验证**：`npx nuxt prepare` + `NODE_ENV=production npm run build` exit 0（1.15 MB / 371 kB gzip）；`db:migrate:local`（0013 ✅，5 commands）+ `db:seed:local`；`wrangler dev` 本地端到端 21 项 PASS；`wrangler deploy --dry-run` exit 0。
- **远程部署**：备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v9/zelm-study-room-before-v9.sql`（38714 字节 / 464 行 / 130 INSERT）；apply 0013（5 commands）；重灌 seed；`npm run deploy` → Version ID `c17ad966-51cf-4981-9f80-c38398589332`；回滚点 v8 `3e7a7fab-c725-407c-94fc-2592b3e47842`。
- **线上复验**：核心 8 路由 200、/login /register 404；注册带头像、好友虚拟会话→发消息、隐私开关（公开日记关闭后匿名 404）、头像点进名片、profile 非法头像 422/预设 200、privacy 非布尔 400；测试账号（id=15）与数据已清理。
- **边界**：不新建 Worker/D1、不碰 auth-db、不新增 npm 依赖、不改 0000–0012；Supabase 配置保持原状；令牌仅进程内存、零落盘。

## v10 决策

### D-048 · v10：附件保存根因修复、书页点击创建、心情改天气、回退规范（2026-12-25）

- **作品保存失败根因**：`components/ContentEditorDialog.vue` 提交时把 `UploadedAttachment[]`（字段名 `original_name`）传给 `appendAttachmentMarkers`，`utils/attachments.ts` 的 `sanitizeName(a.name)` 对 `undefined` 调 `.replace` 抛 `TypeError`，被 catch 成「保存失败，请稍后重试」。修复：`sanitizeName(name: unknown)` 容错，marker 读 `a.name ?? a.original_name`；日记与公共空间新帖同一处根因一并生效。
- **附件错误透出**：`AttachmentDropzone.vue` catch 改取 `e.data.message || e.data.statusMessage || error.value || e.message`，服务端 413「文件不能超过 5MB」、400「文件内容与格式不符」、503「存储服务尚未配置，请联系站长」等原样展示。
- **D1 真读写**：`tool_shortcuts` 与 `conversations/messages` 均读写 D1（无本地数组/内存兜底）；线上 owner 增改删推荐链接 + 聊天发消息刷新/切会话复验通过。
- **去前缀**：`pages/study-room/resources/index.vue` 标题只留「全部资料」或「资料 · 科目」；works 标题「全部项目作品」；全站快照断言无「我的空间 · 」。
- **跳转示例日期**：`BookViewer.vue` 跳转输入 placeholder 示例改 `2027-01-01`；输入该日期空态显示「该日还没有日记」+「新建该日日记」。
- **书页点击创建**：删除生活记录页「写第一篇」「登录后写日记」可见按钮；恢复空书页点击 → `emit('create')`；`section.book-root` `tabindex=0` `role=group` 支持 Enter/Space；未登录点击 → AuthDialog，登录成功后 `watch(loggedIn)` 自动打开创建弹窗（`pendingCreate`），已登录直接开；不恢复可见提示文字。
- **心情改天气**：迁移 `migrations/0014_v10_weather.sql` 重建 `diaries` 表（`weather TEXT NOT NULL DEFAULT 'sunny' CHECK IN ('sunny','cloudy','overcast','rain','windy')`，旧值映射 happy→sunny、calm→cloudy、tired→overcast、low→rain、excited→sunny）；`site_config` 的 `moods` 行线上更名为 `weather`（晴 ☀️ / 多云 ⛅ / 阴 ☁️ / 小雨 🌧️ / 大风 💨）；全链路改名 `WeatherCode`/`WeatherOption`/`DEFAULT_WEATHER`/`parseWeather`/`DiaryMeta`/`ContentEditorDialog`（标签「天气」、select#content-editor-weather、默认 sunny）；不改 0000–0013；全站代码 grep「心情」0（0014 迁移首行注释除外）。
- **删引导小字**：清空 resources/works/chat 空态副文案、`states.ts` M-1/M-2 description、`BookViewer`「点上方按钮写第一篇」改「还没有日记」；`EmptyState.vue` description 为空不渲染 `<p>`。
- **设置页**：`pages/settings/index.vue` 删除可见头部大块，保留 `<h1 class="sr-only">设置</h1>`。
- **回退规范**：`constants/routes.ts` 新增 `isPrimaryNavPath(path)`（7 个主导航 PRIMARY_NAV_KEYS）；`AppSmartLink` 改为 `:replace="useReplace"`（`navigate(e)` 不接受选项）；`AuthDialog` 按 `samePrimarySet` 决定 replace；清理 AppUserMenu 登出、community/new、u/[userId]、life/[slug]、works/[slug]、notifications openNotification 的强制 replace 及多组件 NuxtLink `replace` prop；query 级 `router.replace`（tab/筛选/聊天 conv 同步）保留。
- **回退实测**：7 主界面互跳 `history.length` 不增长；主界面→详情/设置 +1；详情→回主界面 +1；`history.back()` 按预期返回；本地与线上均验证。
- **本地/线上验证**：`npx nuxt prepare`、`NODE_ENV=production npm run build`（1.15 MB / 370 kB gzip）、`wrangler deploy --dry-run` 通过；本地 `wrangler dev` 全路由 200/404、天气创建、空书页点击登录自动弹窗、键盘 Enter、回退实测；远程备份 `zelm-d1-backup-v10`（42477 B / 149 INSERT）→ `0014_v10_weather.sql` ✅（9 commands）→ site_config weather 行更新 → deploy Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`。
- **线上复验**：作品附件 png/jpg/pdf 上传 200 + 公共 URL 200 + D1 attachments 行 + 详情恢复；非法魔数 400「文件内容与格式不符」、超 5MB 413「文件不能超过 5MB」；浏览器端作品创建成功（v10线上复验作品）；owner 推荐链接增改删 200；聊天发送刷新后仍在；线上快照无引导小字/心情/「我的空间 ·」；测试数据与临时 owner 会话已清理（u=4 w=0 att=2 m=4 c=5 sc=0 d=0）。
- **边界**：不新增 npm 依赖、不引入 R2、不改 0000–0013、只新增 0014；不动 auth-db、不碰研究生入口、不改认证/隐私/头像/好友会话/滚动条/弹窗；令牌与 Secrets 仅进程内存，零落盘。

## U 轮决策（D-049，2026-12-30，本地完成，未部署）

### D-049 · U0–U4：深色星空主题换肤、全站语义类迁移、真实时间昼夜循环背景

- **主题方向**：全站切换为深色星空主题——near-black 星底（paper `6 7 12`、surface `16 17 28`）+ 紫/蓝 mesh 光晕 + 星尘点阵；强调色走浅紫 `--color-accent: 167 139 250`，新增 `--color-on-accent: 11 11 18`；全站 `BaseButton` primary 用实心浅紫深字，仅首页 `HomeHero` 主 CTA 用红橙→紫渐变胶囊白字（`--gradient-cta` + `text-on-cta`）；纯 CSS，无位图、不新增依赖。
- **token 与工具类映射**：`assets/css/tokens.css` 第 1–9 节颜色/阴影/mesh/星点/玻璃胶囊/书本阴影全部换为深色值，新增 `--color-overlay` `--color-input-bg` `--color-border-glass` `--shadow-glow` `--gradient-cta|iridescent|glass` `--tracking-display`；`tailwind.config.ts` 只做变量→工具类映射（on-accent / overlay / input-bg / border-glass / on-cta、backgroundImage cta|iridescent|glass、boxShadow glow），不动断点/间距/字号/圆角。
- **语义类迁移**：19 处 `text-surface` → `text-on-accent`（浅底深字改为浅紫底深字）；3 处遮罩 `bg-ink/50|40` → `bg-overlay/65`；全站 .vue 无 `text-surface`、`bg-ink/`、硬编码 hex / `rgb(`。`HomeWordmark` 用 `font-serif-latin` + `tracking-[-0.02em]`，`font-serif-latin` 改本地衬线栈，中文不斜体。
- **昼夜循环背景（U3）**：`utils/day-cycle.ts` 以 9 个锚点（0/300/390/480/720/960/1080/1140/1440 分钟）线性插值 RGB 三元组，时区固定 `Asia/Shanghai`（`Intl.DateTimeFormat en-GB hourCycle h23`），导出 `sampleDayCycle` / `compositeBackground` / `contrastRatio` / `buildDayCycleStyles` / `buildDayCycleBodyStyle`；`components/DayCycleBackground.vue` 为 `fixed inset-0 z-0 pointer-events-none`（`aria-hidden`）的基色层（1.8s transition）+ 3 层漂移（`glowA/glowB/horizon`，只动 transform/opacity，周期 60–90s ×1.15/×1.3）；`prefers-reduced-motion: reduce` 关闭全部 keyframes 与 transition，颜色仍按当前时段静态呈现。
- **层叠顺序**：`DayCycleBackground`（z-0）挂在 `layouts/default.vue` 中 `relative z-10` 内容层的**同级兄弟之前**，不放进内容层；`body::before` / `body::after`（星尘点阵与稀疏亮星）`z-index: 1`、`pointer-events: none`，`body::after` 读 `--pattern-sparkle-opacity`（由 `day-cycle` 的 body style 注入）；星点可见度随昼夜调低（白天最淡）。
- **明度上限（对比度门禁）**：逐分钟 1440 点合成色任一通道不超过 `[32, 48, 92]`（由 `tests/day-cycle.test.ts` 固化）；实测峰值 `[29, 33, 63]`（≤ 上限），最低对比度在 12:13：ink 14.13 / ink-soft 8.04 / ink-faint 5.81 / accent 5.84（均 ≥ 4.5）；24 整点最低 12:00 合成 `[20, 33, 63]`：ink 14.15 / soft 8.05 / faint 5.82 / accent 5.85。黄昏 18:00 锚点由原稿红通道 34 调至合成 29（glowA `[126,80,220]` α0.075 / glowB `[80,75,180]` α0.05 / horizon `[206,105,85]` α0.05）以守住上限。
- **SSR 与 hydration**：`DayCycleBackground` 用 `useState('day-cycle-now')`，服务端与客户端首帧取同一时间戳，`useHead bodyAttrs style` 输出 `--pattern-dot-opacity` 与 `--pattern-sparkle-opacity`；`onMounted` 后才启动 60s 定时器；`$sday-cycle-now` 进入 SSR payload，实测无 hydration mismatch。
- **验证**：`npm test` 14 文件 118 测试全绿；`npm run typecheck` exit 0；`NODE_ENV=production npm run build` exit 0（Σ 1.25 MB / 400 kB gzip）；`npm run smoke:http` 26/26 PASS；预览 22 静态路由 + 6 动态路由均 200/404 且单 h1；AuthDialog / CookieNotice / AppHeader / AppUserMenu / Toast 层叠与 Esc、焦点实测通过。
- **边界**：不改代码逻辑与视觉以外的结构（U1–U3 仅 tokens / tailwind 映射 / 语义类名 / 布局一行挂载 / 新增 3 文件）；不改迁移（仍 0000–0014）、不改 seed、不改 API 契约与依赖；不触碰线上 Worker / 远程 D1；累计 45 项改动（42 M + 3 新文件）未提交、未部署。
- **状态**：本地完成并通过 U4 验收；下一步为独立部署轮——覆盖部署到既有 Worker `zelm-postgraduate-study-room`（域名 luminae.dpdns.org），令牌只经环境变量注入，部署前先核对远程迁移（应无待应用）。

## v2.11 决策（D-050，2026-12-30，本地完成，未部署）

### D-050 · v2.11：主题换成暖灯书房（夜自习室）（本地完成，未部署）

- **主题方向**：在 U 轮深色星空基础上整体换成「暖灯书房」——深胡桃木底（paper 14 12 10 / surface 26 23 20 / surface-muted 38 33 28 / input-bg 18 15 12）+ 琥珀台灯光（accent 224 170 90 / accent-hover 240 186 106）+ 暖白纸字（ink 245 238 224 / ink-soft 205 194 175 / ink-faint 165 155 140）；纯 CSS 无位图，不改布局与组件结构，不新增依赖。
- **改动文件**：
  - assets/css/tokens.css：17 个颜色变量改暖色，并派生 accent-soft 62 48 26、border 58 46 34、border-strong 120 105 85、border-glass 255 250 240、overlay 6 4 2、danger 230 120 105、coral 214 128 80、coral-text 240 150 120、online 122 190 150、skeleton 52 44 36、on-cta 24 18 10；--shadow-glow 改 rgb(224 170 90 / 0.30)；mesh-base 12 10 8、mesh-1/2/3/4 46 36 25 / 58 44 30 / 34 26 18 / 150 124 94；blob 不透明度 0.11 / 0.07 / 0.05；dot 255 236 214 / 0.06、sparkle 255 226 186 / 0.30；--gradient-cta 改琥珀→暖橙、--gradient-iridescent 同调。
  - utils/day-cycle.ts：9 个时间锚点（0/300/390/480/720/960/1080/1140/1440）全部改暖色，phase 名称与时段边界（0/300/480/960/1140 分钟）保持不变；全天明度上限改为 RGB 62 52 36。
  - tests/day-cycle.test.ts：INK 245 238 224、INK_SOFT 205 194 175、INK_FAINT 165 155 140、ACCENT 224 170 90；MAX_R 改 [62, 52, 36]；白天光晕断言改为红通道 > 蓝通道（glowA[0] > glowA[2]）。
  - docs/DESIGN_SYSTEM.md v2.11：§2.1 颜色表、§2.7 阴影、§2.8 mesh 与点阵、§2.9 按钮说明、§2.12 时段表与明度上限、§3.2–§3.5、§9 索引。
- **关键决策**：--color-on-accent 与 --color-on-cta 都为深色 24 18 10；琥珀底上白字对比度不达标，深字 8.91；danger 上深字 6.42。昼夜背景只在深色区间内换色相，不把白天提亮，浅色文字对比度不退化。
- **实测**：静态对比度 ink/paper 16.91、ink-soft/paper 11.09、ink-faint/paper 7.13、accent/paper 9.36、on-accent/accent 8.91、on-accent/danger 6.42、border-strong/paper 3.67、accent/surface-muted 7.65；昼夜逐分钟 1440 点峰值 [55, 40, 27] ≤ [62, 52, 36]，最低对比度在 15:22：ink 12.28 / ink-soft 8.06 / ink-faint 5.18 / accent 6.80。
- **边界**：不改迁移（仍 0000–0014）、不改 seed、不改 API 与业务内容、不新增 npm 依赖、不改布局与组件结构；不动线上 Worker 与远程 D1，令牌不落盘。
- **验证**：npm run typecheck exit 0；npm test 14 文件 118 测试全绿；NODE_ENV=production npm run build exit 0（Σ 1.25 MB / 400 kB gzip）；npm run smoke:http 26/26 PASS。
- **状态**：本地完成（D5 验证已回填）；线上仍 v10（Version ID 6676ea0c-f0df-449b-a5c0-6c90206a4354，回滚点 v9 c17ad966-51cf-4981-9f80-c38398589332），部署另开一轮。


## v2.12 决策（D-051，2026-12-30，本地完成，部署轮另开）

### D-051 · 苔绿窗台主题整改（T1–T5，2026-12-30，本地完成，部署轮另开）

- **视觉基准**：以 `D:\Prompt\theme-previews\03-moss-sill.html` 的 :root 与 PHASES.day 为最终视觉基准，把全站从暖灯书房深色整改成「苔绿窗台」浅色主调（浅苔绿日光为主、夜间深墨绿静谧）+ 真实时间昼夜循环；纯 CSS 无位图、零新增依赖、不引 Web Font / 外部图片 / CDN。
- **T1 令牌**：`assets/css/tokens.css` 21 色换苔绿日间基准（paper 244 247 236、surface 251 254 246、ink 29 37 22、accent 57 106 40、on-accent 246 251 239、danger 176 61 45、on-cta 246 251 239 等），阴影改 `rgb(29 37 22 / 0.08/0.12/0.16/0.12)`、`--shadow-glow` `rgb(57 106 40 / 0.18)`；派生 mesh 五档、三 blob、dot/sparkle、两条苔绿渐变；`body` 移除静态深色遮盖，`.glass-pill` 改 `surface/0.66` + `border/0.55`。
- **T2 布局居中**：`components/AppHeader.vue` 导航胶囊改 `grid-cols-[1fr_auto_1fr]` 三列网格（`w-fit`、`justify-self-start|center|end`），1440px 实测胶囊中心差 0px、导航中心差 4px。
- **T3 昼夜循环**：`utils/day-cycle.ts` 采用 03 预览 PHASES 四时段 27 键（去窗框/窗台键）、9 锚点 0/300/390/480/720/960/1080/1140/1440 闭合、Asia/Shanghai、深浅主题切换处阶跃避免黑白文字插值对比度塌陷；`buildDayCycleBodyStyle` 下发全量 `--color-*`（RGB 三元组）+ 场景变量 + `data-phase`；`components/DayCycleBackground.vue` 12 层 `.moss-bg*`（base/orb/rays/sun/stars 8/leaf 4/dapple 3/motes 8/vignette），reduced-motion 关动画；`tests/day-cycle.test.ts` 8 用例 1440 分钟采样。
- **T4 光标**：`assets/css/tokens.css` 照抄 03 预览 :108–113 的 4 条 data URI 苔绿箭头光标变量（hotspot `1 1`），`body[data-phase="night"]` 自动切浅苔绿，`pointer: coarse` 回退系统 `auto/pointer`；`BookPage.vue:139` 与 `BookViewer.vue:468/480/514/535` 5 处 scoped cursor 改变量引用。
- **T5.0 夜间危险色覆写**：`buildDayCycleBodyStyle` 追加 `--color-danger`（夜间 `248 138 122` / 日间 `176 61 45`）与 `--color-coral-text`（夜间 `242 160 120` / 日间 `140 78 30`）；实测日间 danger/card 5.80、danger/on-accent 5.62、夜间 danger/card 6.64、danger/bg1 7.79、danger/on 7.54（原日间 danger 在夜间 card 仅 2.65）。
- **D-010 例外登记**：D-010「换主题 ≤ 2 文件」本次因昼夜浅色色板、光标与胶囊结构落点扩展到 7 个代码文件（`assets/css/tokens.css`、`components/AppHeader.vue`、`components/BookPage.vue`、`components/BookViewer.vue`、`components/DayCycleBackground.vue`、`tests/day-cycle.test.ts`、`utils/day-cycle.ts`）；未来纯色板微调仍为 `tokens.css` + `day-cycle.ts` 两文件。
- **验证**：typecheck 0、npm test 14 文件 119 全绿、生产构建 Σ 1.26 MB (402 kB gzip)、smoke:http 26/26 PASS；1440 分钟文本对比度最低 ink/bg1 13.18、soft 7.40、faint 5.93、acc 5.54、含 orb 最低 4.84（全 ≥4.5）；§5.3 grep 命中 14 项全在白名单，cursor 声明 9 处、cursor:none 0；浏览器四时段与光标 hotspot 实测通过。
- **状态**：本地完成，未 commit / push / deploy；线上仍 v10（Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`），正式部署另开一轮。

## v2.13 决策（D-052，2027-01-02，本地完成，部署轮另开）

### D-052 · 工具页图标细化 + 背景柔光束 + 真叶形（T6 视觉修正）

- **触发**：用户反馈三条视觉问题——工具页六个图标不随主题变化、与苔绿窗台不符；背景斜线（sun-rays）很奇怪；绿色叶子是方形没有叶子形状。
- **根因**：① 工具页图标只用 clock/check/calendar/heart 四种，且图标壳写 `rounded-full`，但 tailwind.config.ts 的 borderRadius 整体替换为 none/sm/md/lg/xl/pill 五档，`rounded-full` 是无效类（计算值 0px，图标壳成了方形），全站另有 6 个文件同样误用 `rounded-full`；② `utils/day-cycle.ts` 的 sunRays 用 `repeating-linear-gradient(112deg…)` 硬边条纹；③ `.moss-bg__leaf` 的 border-radius 被写成 `0 var(--radius-xl) 0 var(--radius-xl)`（28px 圆角），而非预览基准的 `0 100% 0 100%`。
- **改动**：`components/BaseIcon.vue` 新增 timer（带芽叶计时盘）、breath（三道气流）、countdown（沙漏）三个路径；`pages/tools/index.vue` ToolCard.icon 联合类型扩为 `timer|clock|check|calendar|breath|countdown`，六卡分别用 timer/clock/check/calendar/breath/countdown，图标壳 `rounded-full`→`rounded-pill`；`utils/day-cycle.ts` 新增 `buildSunRays(sky)` 生成 conic-gradient 7 束柔光（每束锥形角 5–10deg、近透明边、中心跟随 `--sunX/--sunY`），并派生 `--color-accent-soft = mixRgb(card, acc, 0.16)` 随昼夜变化；`components/DayCycleBackground.vue` rays 改 inset 0 + 80vw 径向遮罩（white→transparent）+ blur 10px，leaf 改 `0 100% 0 100%`（c/d `100% 0 100% 0`）+ blur 9px；全站 6 文件 `rounded-full` 改 `rounded-pill`（AvatarPicker、ContentStatusBadge、ConversationItem、PostCard、PostCommentItem、chat/index、tools/index）。
- **验证**：typecheck 0；npm test 14 文件 121 全绿（新增 2 用例：柔光束非 repeating-linear、四时段 accent-soft 派生对比度 ≥4.5）；生产构建 exit 0；smoke:http 26/26 PASS；1440px 浏览器实测图标壳圆角 9999px、rays computed background 为 conic-gradient 且 mask-image 生效（此前因 mask 用 rgb 三元组变量写法失效）、leaf border-radius 0px 100%。
- **状态**：本地完成，未 commit / push / deploy；线上仍 v10。

## v2.14 决策（D-053，2027-01-02，本地完成，部署轮另开）

### D-053 · P0–P3 交互与可访问性打磨（一次性落地）

- **背景**：用户要求「提供当前前端优化建议，美化建议，尽可能运用 skill」，加载 impeccable + emil-design-eng 结合 DESIGN_SYSTEM v2.13 下钻代码得到 P0–P3 建议，随后以任务书一次性落地全部。三处实测校正：全站 `transition-colors` 实际 25 处（非 39），缓动由 `tailwind.config.ts` 一处接管；`border-strong` 0.55 仍不足（dawn/day/dusk 对 bg1 2.67/2.77/2.83），必须 0.65；`will-change` 6 处全在 `DayCycleBackground.vue`，仅 :102/:113 含多余 opacity。
- **P0 交互**：`assets/css/tokens.css` 新增 `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`、`--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)`；`tailwind.config.ts` `extend.transitionTimingFunction` 映射 `DEFAULT/out/spring`（不改顶层）；`BaseButton` 过渡改为 color/bg/border/shadow/transform 150ms ease-out，加 `active:scale-[0.98]` 与 motion-reduce 降级；`BaseCard` interactive 改 `transition-[box-shadow,border-color] duration-200 ease-out hover:shadow-md hover:border-border-strong motion-reduce:transition-none`。
- **P1 可访问性**：`:root` 加 `color-scheme: light`、`accent-color: rgb(var(--color-accent))`；`body[data-phase="night"]` 覆写 `color-scheme: dark` 与同一 accent-color；`html { scroll-padding-top: calc(var(--size-nav-pill) + 24px) }`；`::selection` 用 accent 22%；`border-strong` 派生 `mixRgb(bd, acc, 0.42)`→`0.65`，1440 分钟逐点最低 3.11（dawn 3.11/day 3.26/dusk 3.31/night 5.67），`tests/day-cycle.test.ts` 新增断言；**D-010 例外登记**：本次 P0–P3 共改 13 个代码文件（tokens.css、tailwind.config.ts、nuxt.config.ts、BaseButton.vue、BaseCard.vue、BaseHeading.vue、BaseProse.vue、HomeHero.vue、pages/tools/index.vue、DayCycleBackground.vue、BookViewer.vue、utils/day-cycle.ts、tests/day-cycle.test.ts），超出 D-010「换主题 ≤2 文件」范围，按 D-051 先例登记为交互/可访问性专项例外；纯色板微调仍为 tokens.css + day-cycle.ts 两文件。
- **P2 排版**：`tokens.css` `--text-display` 改 `clamp(2.5rem, 6vw, 3.5rem)` 并删除 1024px 覆盖；`BaseHeading` 四档加 `text-balance`；`BaseProse` 与 `HomeHero` slogan 加 `text-pretty`；`HomeHero` 副标题加 `text-balance`；`HomeWordmark` 保持原样由 clamp 接管。
- **P3 细节**：`pages/tools/index.vue` 快捷网页 section 加 `v-if="shortcuts.length || isOwner"` 并删除非站长空态提示（非站长无推荐时整段不渲染）；`nuxt.config.ts` `app.pageTransition = { name: 'page', mode: 'out-in' }` 配 120ms page 过渡（reduced-motion 硬切）；`DayCycleBackground.vue` will-change 仅 transform，≤768px 隐藏 dapple/rays，reduced-motion 两者 animation none；`BookViewer.vue` `.book-leaf` 200ms `var(--ease-out)`、翻页抬起 `translateY(-2px)`、reduced-motion 补 turning 规则，clearTurningSoon ms+80（560+80）≥200ms。
- **验证**：typecheck 0；npm test 14 文件 122 全绿（新增 border-strong 1440 分钟采样用例）；生产构建 Σ 1.27 MB (404 kB gzip)；smoke:http 26/26 PASS；1440 分钟逐点对比度 ink 13.183 / soft 7.395 / faint 5.929 / acc 5.544 / on 5.993 / ink-card 13.326 / acc-card 6.07 / border-strong 3.112；§5.3 白名单 grep 复核；文档回写 DESIGN_SYSTEM v2.14、DECISIONS v1.47、PROGRESS v4.8、ACCEPTANCE v4.4、HANDOFF v4.4、README 与 DATABASE/IA 索引。
- **状态**：本地完成，未 commit / push / deploy；线上仍 v10；停在部署轮 Q1–Q3 决策前。

## v2.15 决策（D-054，2027-01-02，F1–F3 零迁移功能增强，本地完成，部署轮另开）

### D-054 · F1 搜索 / F2 通知分页 / F3 工具导出导入与增强 / 聊天体验（零迁移批次）

- **边界**：不改 migrations/、seeds/、现有 API 契约（只增可选 q/offset/limit 入参与响应体 total/hasMore）、业务数据、D1 表结构；零新增依赖、无 Web Font、无外链图片；保留苔绿窗台主题、昼夜循环与既有改动。
- **F1 内容搜索**：新增 utils/search.ts（normalizeKeyword(raw, max=60) trim + Array.from 截断；likePattern 先转义反斜杠再转义 %/_）；queries/posts.ts listPosts 增 q?: string 并对 p.title/p.content/p.tags 用 LIKE ? ESCAPE 三次绑定，COUNT 与 SELECT 共用 whereSql；server/api/posts/index.get.ts 与 public-feed.get.ts 复用 normalizeKeyword；社区页 300ms 防抖搜索框复用 ?q=（含公开内容 tab）；资料库/作品/生活记录三页加客户端搜索并与科目筛选叠加，生活记录以命中数提示 + 上一处/下一处 + BookViewer focusIndex 高亮（outline 走 token，不新增 §5.3 白名单命中）。
- **F2 通知分页**：queries/notifications.ts listNotifications 增 offset?: number，返回 { items, unreadCount, total, hasMore }，LIMIT ? OFFSET ? 与同条件 COUNT(*)，未读数仍由 countUnreadNotifications 全量统计；server/api/notifications/index.get.ts 默认 limit 20、offset 0；pages/notifications/index.vue 按 route.query.page 翻页，底部上一页/第 X / Y 页/下一页/共 N 条带 aria-current=page，切换类型重置 page=1。
- **F3 工具与聊天**：composables/useToolStore.ts 导出 TOOL_KEYS 与 exportTools/importTools（version=1 + 白名单校验，非法不覆盖）、normalizeTodoList/normalizeWeekPlan 兼容旧格式；工具页无推荐且非站长显示「还没有站长推荐网页」并加导出/导入按钮；待办就地编辑/上下移/清空已完成/计数/截止与优先级；周计划勾选完成、一键复制上周、清空本周；番茄钟当日完成数、可选系统通知（仅用户点击授权后）、专注25→短休5→长休15 自动循环提示；聊天按会话 sessionStorage 草稿、发送失败保留文本并「重试」、轮询未读写 document.title、消息列表 role=log aria-live=polite、按日期分组。
- **验证**：typecheck 0；npm test 15 文件 128 全绿（新增 tests/f1-f3.test.ts 5 用例、通知分页用例、假 DB 适配 LIMIT ? OFFSET ?）；生产构建 Σ 1.31 MB (414 kB gzip)；smoke:http 26/26 PASS；§5.3 grep 15 项全白名单，cursor 声明 9 / cursor:none 0；1440px 浏览器实测工具页导出导入与空态、待办增删编辑与计数、社区 %_\ 搜索 0 报错、通知页 0 控制台错误。
- **F4 决策点（本轮不执行）**：工具云同步（新表 user_tools）、帖子举报（新表 reports）、勋章自动发放、管理数据看板、我的收藏列表、可访问性与首屏核对；涉及新表/迁移/写接口白名单与限流计数调整者需确认后再做。
- **状态**：本地完成，未 commit / push / deploy；线上仍 v10；F4 已由用户确认并执行，见 D-055。

## v2.16 决策（D-055，2027-01-02，F4 六项功能增强，本地完成，部署轮另开）

### D-055 · 工具云同步 / 举报审核 / 勋章自动发放 / 管理看板 / 我的收藏 / 可访问性核对

- **边界**：F4 允许新增迁移；零新增依赖、无 Web Font、无外链图片；保留苔绿窗台主题、昼夜循环与既有改动；不 commit / push / deploy、不写密钥。
- **迁移 0015_v11_f4.sql**（仅本地应用，0000–0014 不动）：新增 `user_tools`（`user_id` FK ON DELETE CASCADE、`tool_key` CHECK IN (todo,week,pomodoro,stopwatch,breathing,countdown)、`payload` CHECK json_valid、`UNIQUE(user_id,tool_key)`）与 `reports`（`target_type` CHECK IN (post,comment)、`target_id`、`reporter_id` FK、`reason` 1–500、`status` pending|resolved|dismissed、`handled_by`、`handled_at`）+ 4 索引；全 15 迁移在 SQLite `:memory:` 应用通过（31 表），本地 D1 `wrangler d1 migrations apply DB --local` 7 commands 成功。
- **查询与触发点**：新增 `queries/f4.ts`（getUserTools/saveUserTools UPSERT、createReport 仅可见目标、listReports/setReportStatus 仅 pending 流转、listMyFavorites JOIN 帖子、awardBadgesForUser 仅 post_count/like_received 按 badges.condition_value INSERT OR IGNORE，checkin_streak 因 checkins 停用保持 manual、getAdminDashboard 7 只读指标）；`queries/posts.ts` 在 createPost 与 togglePostLike(liked) 后调用 awardBadgesForUser。
- **API 与守卫**：新增 7 个接口 `GET/PUT /api/me/tools`、`GET /api/me/favorites`、`POST /api/reports`、`GET /api/admin/reports`、`POST /api/admin/reports/:id/status`、`GET /api/admin/dashboard`；`write-route-registry.ts` 登记 3 条写路由（合计 49），`rate-limit-rules.ts` 增 `me:tools`（10min/60）与 `reports:create`（10min/10）；`tests/api-whitelist.test.ts` 严格对账 83 handlers / 49 writeHandlers / 7 uncovered。
- **界面**：`BaseIcon` 增 flag/chart/cloud；`/tools` 登录后「上传云端 / 下载云端」手动同步（localStorage 仍为主存储）；帖子详情与评论举报入口；新页 `/me/favorites`（分页 + aria-current）、`/admin/reports`（状态筛选/审核/分页）、`/admin/dashboard`（7 卡只读）；`constants/routes.ts` 与 `/me`、`/admin` 入口同步；空态文案独立，不复用 C-2。
- **可访问性核对**：skip-link、main#main-content、聊天 role=log、分页 aria-current、静态资源长缓存均已存在，未重复实现。
- **验证**：typecheck 0；npm test 16 文件 133 全绿（新增 tests/f4.test.ts 5 用例）；production build Σ 1.36 MB (427 kB gzip)；smoke:http 29/29 PASS；§5.3 grep 14 项全白名单、cursor:none 0；1440px 浏览器复核 F4 页面与工具页控制台 error 0。
- **状态**：本地完成，未 commit / push / deploy；线上仍 v10（0015 未上远程 D1）；停在部署轮决策前。
