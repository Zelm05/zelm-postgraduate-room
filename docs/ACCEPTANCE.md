# Zelm Postgraduate Room · 全站验收报告（ACCEPTANCE）

> 阶段：v10（已上线）+ 阶段 1–10 框架层加固（本地完成，未部署）+ U0–U4 + v2.11 历史主题 + T1–T6 苔绿窗台 + P0–P3 打磨 + F1–F4 功能增强（本地完成，部署轮另开）
> 文档版本：v4.7（遗留表与交叉索引一致性修订）
> 状态：本地验收通过，v10 部署并线上复验通过（2026-12-25，Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）；阶段 1–10、U0–U4、T1–T6、P0–P3 与 F1–F4 本地验收通过、未部署
> 相关文档：[PROJECT_BRIEF](./PROJECT_BRIEF.md) · [IA](./IA.md) · [DATABASE](./DATABASE.md) · [DESIGN_SYSTEM](./DESIGN_SYSTEM.md) · [DECISIONS](./DECISIONS.md) · [PROGRESS](./PROGRESS.md) · [HANDOFF](./HANDOFF.md)

## 0f. F4 六项功能增强验收（本地，部署轮另开）

- **结论**：本地通过；迁移 0015 仅本地应用，线上仍 v10（0000–0014，29 表）；零新增依赖、无 Web Font、无外链图片；保留苔绿窗台主题与昼夜循环。
- **自动验证**：npm run typecheck exit 0；npm test 16 文件 133 全绿（api-whitelist 83/49 严格对账、新增 tests/f4.test.ts 5 用例）；production build exit 0（Σ 1.36 MB / 427 kB gzip）；npm run smoke:http 29/29 PASS（新增 /me/favorites、/admin/reports、/admin/dashboard）。
- **门禁复核**：§5.3 grep 14 项全白名单（未新增硬编码色值、任意值或 box-shadow）；cursor 声明 14 处、cursor:none 0；1440 分钟对比度与昼夜循环用例全部通过。
- **浏览器实测（localhost:8801，1440x900）**：/tools、/me/favorites、/admin/reports、/admin/dashboard、/community 各恰 1 个 h1，空态文案为「还没有收藏的帖子」「暂无待处理举报」，data-phase=day，控制台 error 0；未登录 GET /api/me/tools、/api/me/favorites、/api/admin/dashboard、/api/admin/reports 均 401，POST /api/reports 404（只读守卫）。
- **可访问性核对**：skip-link、main#main-content、聊天 role=log、分页 aria-current 与静态资源长缓存均已存在。

## 0e. F1–F3 零迁移功能增强验收（本地，F4 决策点）

- **结论**：本地通过；零迁移批次，不改 migrations/seed/现有 API 契约/业务数据/D1 表结构；零新增依赖、无 Web Font、无外链图片；保留苔绿窗台主题、昼夜循环与既有改动。
- **自动验证**：npm run typecheck exit 0；npm test 15 文件 128 全绿（api-whitelist 严格对账 76/46 未变）；production build exit 0（Σ 1.31 MB / 414 kB gzip）；npm run smoke:http 26/26 PASS。
- **门禁复核**：§5.3 grep 15 项全白名单（BookViewer 新命中高亮改 outline，未新增 box-shadow 命中）；cursor 声明 9 处、cursor:none 0；1440 分钟对比度与昼夜循环用例全部通过。
- **浏览器实测（localhost:8801，1440x900）**：/tools 显示「还没有站长推荐网页」及导出/导入按钮与隐藏 file input；/tools/todo 新增、就地编辑、计数「共 1 项 · 已完成 0 项」与 localStorage 持久化正常；/community?q=%25_%5C 特殊字符搜索 0 报错、输入框回显 %_\；/notifications 渲染 0 控制台错误；全站控制台 error 0。
- **F4 决策点**：工具云同步（user_tools）、举报（reports）、勋章自动发放、管理看板、我的收藏列表、可访问性核对，本轮不执行。
## 0d. P0–P3 交互与可访问性打磨验收（本地，部署轮另开）

- **结论**：本地通过；只改样式/组件交互/可访问性/排版/细节与文档，不改 migrations/、seeds/、server/api/、queries/、数据库、业务数据与文案；零新增依赖、零位图、零 Web Font、零新增硬编码色值。
- **改动面（13 代码文件）**：`assets/css/tokens.css`、`tailwind.config.ts`、`nuxt.config.ts`、`components/BaseButton.vue`、`components/BaseCard.vue`、`components/BaseHeading.vue`、`components/BaseProse.vue`、`components/HomeHero.vue`、`pages/tools/index.vue`、`components/DayCycleBackground.vue`、`components/BookViewer.vue`、`utils/day-cycle.ts`、`tests/day-cycle.test.ts`。
- **自动验证**：`npm run typecheck` exit 0；`npm test` 14 文件 122 测试全绿（新增 border-strong 1440 分钟采样断言）；`$env:NODE_ENV='production'; npm run build` exit 0（Σ 1.27 MB / 404 kB gzip）；`npm run smoke:http` 26/26 PASS。
- **对比度复验（1440 分钟逐点最低）**：ink 13.183、soft 7.395、faint 5.929、acc 5.544、on/acc 5.993、ink/card 13.326、acc/card 6.07；border-strong/bg1 **3.112**（dawn 3.11 / day 3.26 / dusk 3.31 / night 5.67）≥3，v2.12 遗留项「过渡段 2.22/2.28/2.31」**已关闭**（mix 0.42→0.65）。
- **实测要点**：BaseButton 过渡属性含 color/background-color/border-color/box-shadow/transform 150ms var(--ease-out)，active scale 0.98，motion-reduce 降级；BaseCard interactive hover shadow-md + border-border-strong 200ms；:root color-scheme light / accent-color accent，night 覆写 dark；html scroll-padding-top calc(nav-pill+24px)；::selection accent 22%；--text-display clamp(2.5rem,6vw,3.5rem) 连续缩放；BaseHeading 四档 text-balance；BaseProse/HomeHero slogan text-pretty；HomeHero 副标题 text-balance；/tools 非站长无推荐时不渲染推荐 section；pageTransition page out-in 120ms，reduced-motion 硬切；DayCycleBackground will-change 仅 transform（6 处），≤768px 隐藏 dapple/rays，reduced-motion 两者 animation none；BookViewer .book-leaf 200ms ease-out、turning translateY(-2px) opacity 0.92、reduced-motion 无位移，clearTurningSoon ms+80（560+80）≥200。
- **浏览器补充复核（1440px，dev server localhost:8801）**：HomeHero h1 56px、副标题 text-wrap balance 单行、slogan pretty；CTA computed transition-property 含 color/background-color/border-color/box-shadow/transform 0.15s cubic-bezier(0.22,1,0.36,1)，class 含 min-h-touch/min-w-touch；:root color-scheme light、accent-color rgb(57,106,40)，scroll-padding-top 76px；胶囊中心 720 / 导航中心 724（差 ≤4）；body[data-phase=night] 时 color-scheme dark；临时插入原生 checkbox/select 在日间 computed accent 为 rgb(57,106,40)，夜间随 accent 变量变化；`.page-enter-active` 规则已加载；/tools 非站长不渲染推荐 section，六卡图标壳 border-radius 9999px 且均含 svg；`.moss-bg` 内 will-change 全为 transform（18 元素，无 opacity）；≤768px 隐藏 dapple/rays 规则存在于已加载 CSS；控制台 error 0。
- **遗留/待办**：cta hover 阴影与按下 scale 的逐帧实测、375/768/1024 三档视口下字标与 HomeHero 孤字、锚点跳转不被胶囊遮挡、路由切换 120ms 逐帧、翻页 200ms 抬起逐帧待在浏览器中人工抽查；部署另开一轮，线上仍 v10。品牌词仍是 Zelm Postgraduate Room（文案未动，属既有决策）。

## 0c. T6 视觉修正验收（本地，部署轮另开）

- **结论**：本地通过；只改样式/主题/背景/图标/文档，不改 migrations/、seeds/、server/api/、queries/、数据库、业务数据与文案；零新增依赖、零位图。
- **改动面（11 代码文件）**：`components/BaseIcon.vue`、`components/DayCycleBackground.vue`、`components/AvatarPicker.vue`、`components/ContentStatusBadge.vue`、`components/ConversationItem.vue`、`components/PostCard.vue`、`components/PostCommentItem.vue`、`pages/tools/index.vue`、`pages/chat/index.vue`、`tests/day-cycle.test.ts`、`utils/day-cycle.ts`。
- **自动验证**：`npm run typecheck` exit 0；`npm test` 14 文件 121 测试全绿（新增 2 用例）；`$env:NODE_ENV='production'; npm run build` exit 0；`npm run smoke:http` 26/26 PASS。
- **浏览器实测（1440px）**：工具页 6 个图标壳 border-radius `9999px`（此前 `rounded-full` 未在 Tailwind 配置中定义，计算值 0px，呈方形）；六卡图标分别为 timer/clock/check/calendar/breath/countdown；背景 `.moss-bg__rays` computed backgroundImage 为 conic-gradient，mask-image 生效（此前写法在 Chromium 失效导致斜条纹整块铺出），filter blur(10px)；`.moss-bg__leaf` computed border-radius `0px 100%`（c/d 对称），blur 9px；`--color-accent-soft` 由 body 变量随昼夜下发，夜间自然变深（对比度 ≥4.5）。
- **遗留项**：border-strong 昼夜过渡段对 bg1 2.22/2.28/2.31 仍 <3（v2.12 记录，未改）；部署另开一轮，线上仍 v10。

## 0b. T1–T5 苔绿窗台主题整改验收（本地，部署轮另开）

- **结论**：本地通过；只改样式/主题/背景/光标/文档，不改 migrations/、seeds/、server/api/、queries/、业务数据与文案；零新增依赖、不引 Web Font / 外部图片 / CDN；未 commit / push / deploy。
- **改动面存证**：7 个代码文件（`assets/css/tokens.css`、`components/AppHeader.vue`、`components/BookPage.vue`、`components/BookViewer.vue`、`components/DayCycleBackground.vue`、`tests/day-cycle.test.ts`、`utils/day-cycle.ts`）+ 8 份文档（DESIGN_SYSTEM v2.12、DECISIONS v1.45、PROGRESS v4.6、ACCEPTANCE v4.2、HANDOFF v4.2、README、DATABASE.md:430、IA.md:343）。
- **自动验证**：`npm run typecheck` exit 0；`npm test` 14 文件 119 测试全绿；`$env:NODE_ENV='production'; npm run build` exit 0（Σ 1.26 MB / 402 kB gzip）；`npm run smoke:http` 26/26 PASS；测完 workerd/wrangler 与临时端口无残留。
- **§5.3 grep 14 项全白名单**：BookViewer.vue:211、:404/:410、tools/index.vue:137、AttachmentDropzone.vue:134、DayCycleBackground.vue:44/45/46/47/51/52/53/54/61；`cursor:` 声明共 9 处、`cursor:none` 0；4 条 data URI 光标与 `03-moss-sill.html:108–113` 逐字符一致、hotspot `1 1`。
- **浏览器实测**：1440px 胶囊中心差 0px、导航中心差 4px；dawn/day/dusk/night 四时段 body 背景渐变、日轮、叶影、星尘与 `data-phase` 同步变化（dawn rgb(31,40,24)、日轮 288/630、叶影 0.5；day rgb(29,37,22)、921.59/126、0.62；dusk rgb(36,35,24)、1152/630、0.55；night rgb(232,239,225)、1094.39/126、0.8、dot 0.140/sparkle 0.600）；日间与夜间 computed cursor 均 `url(...) 1 1, auto/pointer`；控制台 error 0、hydration mismatch 0。
- **对比度复验（1440 分钟）**：最低 ink/bg1 13.18、soft 7.40、faint 5.93、acc 5.54、on/acc 5.99、ink/card 13.33、acc/card 6.07；含 orb 叠加最低 4.84（全 ≥4.5）。T5.0 夜间危险色：日间 danger/card 5.80、danger/on-accent 5.62；夜间 danger(248 138 122)/card(28 38 25) 6.64、danger/bg1 7.79、danger/on 7.54（原日间 danger 在夜间 card 仅 2.65）；夜间 coral-text/card 7.51。非文本 border-strong 日间纸底 3.18、夜间 3.73 ≥3（过渡段 dawn/day/dusk 2.22/2.28/2.31 记为遗留项）。
- **文档回写与遗留项**：正式部署另开一轮；线上仍 v10（Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）。

## 0a. v2.11 暖灯书房换色验收（本地，未部署）

- **结论**：本地通过；只改颜色与派生变量，不改布局、组件结构、API、迁移（仍 0000–0014）、seed 与依赖；未 commit / push / deploy。
- **自动验证**：npm run typecheck exit 0；npm test 14 文件 118 测试全绿；NODE_ENV=production npm run build exit 0（Σ 1.25 MB / 400 kB gzip）；npm run smoke:http 26/26 PASS（2026-12-30 实测）。
- **静态检查**：源码（*.vue / *.ts / *.css，排除 node_modules/.nuxt/.output/.wrangler）中旧紫蓝字面量 167 139 250、126 74 255、30 90 200、56 110 220 等命中 0；pages/layouts/components 硬编码色值 0。
- **静态对比度**：ink/paper 16.91、ink-soft/paper 11.09、ink-faint/paper 7.13、accent/paper 9.36、on-accent/accent 8.91、on-accent/danger 6.42、border-strong/paper 3.67、accent/surface-muted 7.65，全部达标。
- **昼夜背景**：峰值 [55, 40, 27] ≤ 上限 [62, 52, 36]；最低 15:22：ink 12.28 / ink-soft 8.06 / ink-faint 5.18 / accent 6.80。
- **文档同步**：DESIGN_SYSTEM v2.11、DECISIONS v1.44（D-050）、PROGRESS v4.5、ACCEPTANCE v4.1、HANDOFF v4.1、README 索引。

## 0. U 轮验收结论（本地，2026-12-30，未部署）

- **通过（本地）**。U0–U4「深色星空换肤 + 全站主题换肤 + 昼夜循环背景」逐个阶段实施并复核；U4 只做本地验收与文档回写，未改任何代码逻辑与视觉、未改迁移（仍 0000–0014）、未改 seed / API / 依赖、未写密钥、未 commit / push / deploy；线上仍为 v10（Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）。

### 改动面存证

- `git status`：**42 个 M + 3 个新文件 = 45 项**，分支 `main`（`d0543d1`，与 origin/main 同步）。新文件：`utils/day-cycle.ts`、`components/DayCycleBackground.vue`、`tests/day-cycle.test.ts`。
- 42 个 M 文件：`README.md`、`assets/css/tokens.css`、`components/{AnnouncementBar,AppFooter,AppHeader,AppMobileNav,AppNavItem,AppUserMenu,AuthDialog,BadgeCard,BaseButton,BookViewer,ChatComposer,ContentEditorDialog,ConversationItem,CookieNotice,EmptyState,HomeHero,HomeWordmark,PostCard,PostComposer,PostTabBar,SiteConfigForm}.vue`、`docs/DESIGN_SYSTEM.md`、`layouts/default.vue`、`pages/admin/{announcements,content,users}/index.vue`、`pages/chat/index.vue`、`pages/community/{index,[id],new}.vue`、`pages/notifications/index.vue`、`pages/settings/index.vue`、`pages/tools/{index,countdown,pomodoro,stopwatch,todo,week-plan}.vue`、`pages/u/[userId].vue`、`tailwind.config.ts`（U4 回写后再加 `docs/{PROGRESS,DECISIONS,ACCEPTANCE,HANDOFF}.md`）。
- `git diff --stat`：42 files changed, 286 insertions(+), 201 deletions(-)。抽核 diff：`tokens.css` 只动第 1–9 节颜色/阴影/mesh/星点/玻璃/书本字面值（U1 换为深色 deep 值）与末尾 body / 伪元素挂载区（`z-index` 0→1、`--pattern-sparkle-opacity`）；`layouts/default.vue` 只增 `<DayCycleBackground />` 一行与一处 `text-on-accent`；`tailwind.config.ts` 只增映射键；`DESIGN_SYSTEM` 的 §2.12/§3.5 为新增；无越界改动；无迁移、seed、`package.json` 变更。
- U1–U3 关键事实：`tokens.css` 深色值（paper `6 7 12`、surface `16 17 28`、surface-muted `26 28 44`、accent-soft `42 31 77`、ink `240 241 250`、ink-soft `178 184 204`、ink-faint `150 156 176`、accent `167 139 250`、accent-hover `187 164 255`、on-accent `11 11 18`、border `58 63 88`、border-strong `107 113 148`、border-glass `255 255 255`、overlay `0 0 0`、input-bg `11 12 21`、danger `248 113 113`、coral `255 138 101`、coral-text `255 154 122`、online `52 211 153`、skeleton `38 43 64`、on-cta `255 255 255`）；新工具类 `on-accent`/`overlay`/`input-bg`/`border-glass`/`on-cta`、`backgroundImage cta|iridescent|glass`、`boxShadow glow`、`tracking-display`；`BaseButton` 增 `variant="cta"`，`HomeHero` 主 CTA 用 `bg-cta text-on-cta`；19 处 `text-surface`→`text-on-accent`、3 处 `bg-ink/40|50`→`bg-overlay/65`。

### 自动验证（U4 现场执行）

| 命令 | 结果 |
| --- | --- |
| `npm run typecheck` | exit 0（余两条既有 WARN：`compileRouteTemplate` 重复导入 / `RateLimitRule` 重复导入） |
| `npm test` | **14 文件 / 118 测试全绿**（1.53s；含 `tests/day-cycle.test.ts` 8 条） |
| `$env:NODE_ENV='production'; npm run build` | exit 0，**Σ Total size 1.25 MB / 400 kB gzip** |
| `npm run smoke:http` | **26/26 PASS** |
| 进程清理 | 退出后 `workerd=0`、`wrangler=0`、无 87xx 监听；预览 job 已 kill，临时脚本已删 |

### 静态检查与可访问性

- 全站 `.vue`（97 个，排除 node_modules/.nuxt/.output/.wrangler）：`text-surface` = 0、`bg-ink/` = 0、硬编码 `#[0-9a-fA-F]{3,8}` = 0、`rgb(` = 0、`rgba(` = 0；`rgb(` 只出现在 `utils/day-cycle.ts:159/170` 的样式字符串生成处。
- 语义类使用与映射：`bg-input-bg` 43 处 / 18 文件；`bg-surface/95` 1/1；`border-border-glass/20` 6/5；`bg-cta` 1/1；`text-on-cta` 1/1；`text-on-accent` 18/16；`font-serif-latin` 3/3；`tracking-[-0.02em]` 3/3；`text-accent/50` 1/1——全部在 `tailwind.config.ts` 有映射。
- 聚焦可见性：`focus-visible:shadow-focus` 出现于 46 个文件（AppHeader 2、AuthDialog 6、BaseButton 1、ContentEditorDialog 12、AppUserMenu 4、BookViewer 5、AppMobileNav 3、settings 9 等）。
- `prefers-reduced-motion: reduce` 下 `.day-cycle__drift` 动画与 `.day-cycle__base/.day-cycle__glow/.day-cycle__horizon` 过渡全部关闭，颜色仍按当前时段静态呈现。
- 浏览器实测（dsh-browser 打开本地预览 8797）：console error / warn = 0；`.day-cycle` phase class `day-cycle--day`、漂移动画运行（62.3s）；AuthDialog teleport 到 body、`role=dialog` `z-50` 居中 448×404，点击中心落在 dialog 内，输入框 bg `rgb(11,12,21)` / color `rgb(240,241,250)` / border `rgb(107,113,148)`，Esc 关闭成功；AppHeader sticky `top-0 z-30`；CookieNotice `z-40`（外层 pointer-events-none、内层 pointer-events-auto）；AppUserMenu 下拉 `z-40`；`body::before/::after` pointer-events none；横向溢出 0。

### 预览 SSR 实测（wrangler dev 127.0.0.1:8797，测完已停）

- 首页 200（len 40872）：`<body style="--pattern-dot-opacity:0.423;--pattern-sparkle-opacity:0.109">`，对应当日 10:08（Asia/Shanghai）时段；`$sday-cycle-now` 进入 SSR payload；`.day-cycle` 节点位置 31421 < `relative z-10` 内容层 32339（同级兄弟在前）；HTML 内联 CSS 中 `body:before/body:after` 为 `position:fixed; inset:0; pointer-events:none; z-index:1`，`body:after` 读 `opacity:var(--pattern-sparkle-opacity,1)`；响应体无 `Hydration` / `mismatch` 文案。
- 22 条静态路由（与 `scripts/smoke.mjs` `STATIC_ROUTES` 同集）全部 200、每页恰好 1 个 h1、无 mismatch；动态抽测 `/study-room/life/2026-12-25-91abab` 200 单 h1、`/community/3` 200 单 h1、`/community/999999` 404 单 h1、`/u/3` 200 单 h1、`/study-room/works/nonexistent` 404 单 h1、`/admin/announcements` 200 单 h1。API 匿名抽测：`/api/posts?tab=latest` 200、`/api/public-feed?kind=diary` 200（1 条）、`/api/public-feed?kind=work` 200（空）、`/api/users/search?q=a` 401、`/api/admin/announcements` 401。

### 对比度复验

| 组合 | 对比度 | 门槛 | 结论 |
| --- | --- | --- | --- |
| paper 上 ink / ink-soft / ink-faint / accent | 17.89 / 10.18 / 7.36 / 7.40 | ≥ 4.5 | 通过 |
| on-accent 对 accent / danger | 7.21 / 7.09 | ≥ 4.5 | 通过 |
| danger 对 paper | 7.28 | ≥ 4.5 | 通过 |
| input-bg `[11,12,21]` 上 ink / ink-soft / ink-faint / accent | 17.32 / 9.86 / 7.13 / 7.16 | ≥ 4.5 | 通过（与 DESIGN_SYSTEM §3 一致） |
| 昼夜背景逐分钟 1440 点合成色峰值 | `[29, 33, 63]` | ≤ 上限 `[32, 48, 92]` | 通过 |
| 12:13 合成 `[21, 33, 63]`：ink / ink-soft / ink-faint / accent | 14.13 / 8.04 / 5.81 / 5.84 | ≥ 4.5 | 通过（全天最低） |
| 12:00 合成 `[20, 33, 63]`：ink / ink-soft / ink-faint / accent | 14.15 / 8.05 / 5.82 / 5.85 | ≥ 4.5 | 通过（24 整点最低） |
| 其他整点 00:00 / 06:00 / 08:00 / 16:00 / 18:00 / 23:00 | ink 15.61 / 15.16 / 14.67 / 14.67 / 15.61 / 15.61 | ≥ 4.5 | 通过 |
| `border-border-glass/20` 对 surface | ≈ 1.05 | 非文本 3:1 仅适用于控件边界 | 装饰性玻璃描边，不作控件边界；控件边界用 `border-strong`，对 surface 3.95 ≥ 3 |

### 文档回写与遗留项

- 版本：PROGRESS v4.4、DECISIONS v1.43（D-049）、ACCEPTANCE v4.0、HANDOFF v4.0、README 索引；DESIGN_SYSTEM 保持 v2.10（规格与代码一致，未改）。
- 遗留：① 全站未提交、未部署（45 项 + 本轮文档回写），下一轮独立部署；② 部署前核对远程迁移应无待应用；③ 星辰动效在真实设备上的主观观感需部署后目视确认；④ 阶段 1–10 与 U 轮改动合并一次部署。

## 0. 阶段 1–10 框架层加固验收结论（本地，2026-12-26，未部署）

- **通过（本地）**。10 个阶段自上而下实施；未改 migrations（仍 0000–0014）、未改 seed 内容、未部署、未写任何密钥；线上仍为 v10（Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）。
- **命令总结果**：`npm test` 13 文件 110 测试全绿；`npm run typecheck` exit 0（余两条既有 WARN：`compileRouteTemplate` 重复导入 / `RateLimitRule` 重复导入）；`NODE_ENV=production npm run build` exit 0（Σ Total size 1.24 MB / 397 kB gzip）；`npm run smoke:http` 26/26 PASS；本地预览 127.0.0.1:87xx 已停、无 workerd/wrangler 残留。
- **阶段 1 限流补全**：28 个原先未限流写接口全部覆盖（`RATE_LIMIT_RULES` 22 条）；admin 5 条 + logout 保持豁免（`tests/api-whitelist.test.ts` uncovered 集合恰为 6 条）；405 优先于 429 不变；新增规则命中与阈值测试。
- **阶段 2 安全头与缓存**：安全响应头（`X-Content-Type-Options` / `Referrer-Policy` / `X-Frame-Options` / `Permissions-Policy` / 生产 HSTS / `Content-Security-Policy-Report-Only`）与分类缓存（`/images/**` `/_nuxt/**` `/favicon.svg` `/robots.txt` 长缓存；`/api/**` no-store）已配在 `nuxt.config.ts` 的 `nitro.routeRules`（Nitro 2.14 无全局 `nitro.headers` 字段）；`tests/security-headers.test.ts` 5 测试。
- **阶段 3 惰性清理与 robots**：`server/utils/cleanup.ts`（`maybeCleanupExpired` 5% 概率由 `getCurrentUser` / `checkRateLimit` 触发，删除过期 sessions 与超窗 rate_limits，失败吞掉）；`layouts/default.vue` robots computed，私域前缀 `/admin` `/settings` `/me` `/chat` `/notifications` `/tools` 为 `noindex, nofollow`，其余 `index, follow`；`tests/cleanup.test.ts` 9 测试。
- **阶段 4 导航单源与工程化**：`constants/nav.ts` `DEFAULT_NAV_ITEMS` 由 `PRIMARY_NAV_LABELS` 派生；头部桌面导航 `lg:flex`、移动导航 `lg:hidden`；`scripts/fix-import-types.mjs` + `npm run typecheck`；`scripts/smoke.mjs` + `npm run smoke:http`；CI 增 Typecheck 步骤；devDependencies 固定 `wrangler 4.123.0` 等。
- **阶段 5 SEO 收尾与框架资产清理**：`constants/routes.ts` `CANONICAL_QUERY_KEYS` 白名单（page/sort/tag/kind/q）与 `canonicalPathWithQuery`；sitemap 22 条静态路由 + 动态路由注释；删除 `components/FriendItem.vue`、`components/FriendRequestItem.vue`、`server/utils/resend.ts`（DATABASE.md 记恢复说明），保留 `AnnouncementBar.vue`；429 结构化日志（`event: rate_limit_exceeded`）；smoke 改直启 node 并 taskkill 清树；`tests/canonical.test.ts` 6 + `tests/stage5.test.ts` 4。
- **阶段 6 公告系统**：`queries/announcements.ts` 扩展后台查询/增改启停删（参数化 SQL）；API `GET|POST /api/admin/announcements`、`POST /api/admin/announcements/:id/{update,delete,toggle}`（requireAdminOrOwner；写路由登记 + 限流 `admin-announcements:write` 10min/60）；`pages/admin/announcements/index.vue` 管理页 + 后台入口卡；`layouts/default.vue` `useFetch('/api/announcements')` 挂 `AnnouncementBar`（仅 `/` 与 `/community`，空公告不渲染）；`tests/announcements.test.ts` 3 测试。
- **阶段 7 通知未读数**：`queries/notifications.ts` 抽出 `countUnreadNotifications`；新增 `GET /api/notifications/unread-count`（requireUser）；`POST /api/notifications/read-all` 与 `POST /api/notifications/:id/read` 返回更新后 `unreadCount`；`composables/useNotificationUnread.ts` 5s 轮询（`document.hidden` 暂停、登录态变化启停、`onUnmounted` 清理）；`AppHeader.vue` 通知铃铛红点（>99 显示 99+、aria-label 带未读数，未登录不请求）；`pages/notifications/index.vue` 列表结果同步全局计数；`tests/notifications-unread.test.ts` 8 测试。
- **阶段 8 删除级联清理附件**：`server/utils/attachment-cleanup.ts` `cleanupContentAttachments`（正文末尾附件标记 + `extraUrls` 反解 storage_path → 按 owner 查 `attachments` → 先删 Storage 对象成功后再删行，失败 warn 保留行，整体异常吞掉）；五个删除入口（日记 / 资料 / 作品 / 评论 / 后台内容）经 `beforeDelete` 钩子接入；`supabaseStorage.ts` 导出 `publicObjectPrefix`；`tests/attachment-cleanup.test.ts` 9 测试；假存储预览实测六条路径均调用对象删除。
- **阶段 9 后台内容 5 tab + 401 弹框**：`queries/admin.ts` 支持 `diaries/resources/works/posts/comments` 5 类分页搜索（`normalizeAdminContentPage` / `listAdminContentPage`，q 截 60 字 LIKE ESCAPE 转义），`deleteAdminContent` 覆盖 5 类并走附件清理；`GET /api/admin/content` 接 `q/page/pageSize`；`pages/admin/content/index.vue` 5 tab + 搜索 + 分页；`plugins/auth-expired.client.ts` 全局 401 自动弹 `AuthDialog`（非 /api/auth/*，弹一次）；`tests/admin-content.test.ts` 16 测试。
- **阶段 10 契约收口与账号数据权**：`queries/publicFeed.ts` `listPublicFeed(db, page, pageSize, { kind?, q? })`（kind 仅 diary/resource/work；q 截 60 字，`LIKE ? ESCAPE '\'`，`escapeLikePattern` 转义 `\ % _`）；`GET /api/public-feed` 接 `kind/q/page/pageSize`，无效 kind 400；`POST_TABS` 收敛为 latest/hot/mine，`GET /api/posts?tab=public` 400；6 张已建表未启用（checkin_items、checkins、time_capsules、tree_holes、email_verify_codes、human_checks）在 `docs/DATABASE.md` 标注并同步 README；新增 `GET /api/me/export`（requireUser，`Content-Disposition: attachment`，仅本人公开资料 + diaries/resources/works/posts/comments/tool_shortcuts/notifications，无 sessions/token_hash/password_hash/其他用户数据）；新增 `POST /api/me/delete`（requireUser，逐条 `cleanupContentAttachments` → `users.status='deleted'` → 吊销全部 sessions → `clearSessionCookie` → `{ok:true}`；写路由登记 + 限流 `me:delete` 10min/3）；`pages/settings/index.vue` 增「导出我的数据」「注销账号」二次确认（输入「注销」）与 localStorage 说明；`tests/stage10.test.ts` 6 组；`tests/api-whitelist.test.ts` handlers 76 / writeHandlers 46。
- **预览实测（阶段 10）**：`/api/me/export` 未登录 401；登录后 200 且 JSON 不含 `sessions` / `token_hash` / `password_hash`；`POST /api/me/delete` 未登录 401；`GET /api/posts?tab=public` 400；`GET /api/public-feed?kind=diary&q=` 正常 200；无残留 workerd。
- **文档同步**：README v3.9、IA v4.0、DATABASE v3.12、HANDOFF v3.9、ACCEPTANCE v3.9、SECRETS v2.0。

## 0. v10 验收结论（本地 + 线上，2026-12-25）

- **通过**。v10（D-048）九项：修复「新增项目作品上传失败」（根因 `utils/attachments.ts` `sanitizeName(a.name)` 对 undefined 调 `.replace` 抛 TypeError；改读 `a.name ?? a.original_name` 并容错）；`AttachmentDropzone` 透出服务端具体错误；`tool_shortcuts` 与 `conversations/messages` D1 真读写复验；去「我的空间 · 」前缀；`BookViewer` 跳转示例日 2027-01-01；生活记录书页点击/Enter/Space 创建（删两按钮、未登录登录后自动开弹窗）；心情改天气（迁移 0014，全链路改名）；删引导小字（`EmptyState` description 为空不渲染）；设置页 sr-only h1；回退优化 `isPrimaryNavPath`。已上线：Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`。
- **本地**：`npx nuxt prepare` + `NODE_ENV=production npm run build` exit 0（Σ 1.15 MB / 370 kB gzip）；`db:migrate:local` 9 commands（`0014_v10_weather.sql` ✅）；`db:seed:local` exit 0；`wrangler deploy --dry-run` exit 0；`wrangler dev` 全路由 200/404、三态、WCAG、键盘（空书页 Enter/Space）、CRUD、上传（png/jpg/pdf，非法魔数 400、超 5MB 413）、回退 history 实测均通过；grep 无引导小字/「我的空间 ·」/心情。
- **远程**：D1 备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v10/zelm-study-room-before-v10.sql`（42477 字节 / 149 INSERT）；`migrations list --remote` 仅差 `0014_v10_weather.sql` → apply 成功（9 commands）；远程 `site_config` 的 `moods` 行 UPDATE 为 `weather`（5 项天气）；未重灌 seed，保留既有用户/聊天/推荐链接。
- **线上复验**：`/api/site-config` 含 weather 无 moods；works 页含「全部项目作品」无「我的空间」；life 页无「写第一篇」；八个页面 HTML 快照无「点击「添加」「从左侧挑选」「发第一条消息」「点上方按钮」「写第一篇」「我的空间 ·」「心情」；作品附件 png/jpg/pdf 上传 200（id 10/11/12）+ 公共 URL 200 + D1 attachments 行 + 详情恢复；浏览器作品创建成功（works id=9，description 含附件标记）；非法魔数 400「文件内容与格式不符」、6MB 413「文件不能超过 5MB」；owner 推荐链接增改删 200；聊天发消息刷新后仍在、切会话可见、D1 messages 行持久化；`BookViewer` placeholder 浏览器确认「页码 1–1 或 2027-01-01」；history.length 实测：7 主界面互跳不增长、详情 +1、回主界面 +1、`history.back()` 正确。测试数据已清理：works 5–9、attachments 7–13、messages id=8、临时 owner session；最终远程计数 u=4 w=0 att=2 m=4 c=5 sc=0 d=0。
- **未做**：五档视口 / console / hydration 的 headless 浏览器复测本轮未重跑。

## 0. v9 验收结论（本地 + 线上，2026-12-25）

- **通过**。v9（D-047）九项：好友即会话、生活记录书跳转并入控制条且书页去点写、全局隐藏滚动条、头像可点 + 隐私四开关（迁移 0013）、注册/资料八选预设头像、弹窗限高 `max-h-[calc(100vh-4rem)]` 居中。已上线：Version ID `c17ad966-51cf-4981-9f80-c38398589332`，回滚点 v8 `3e7a7fab-c725-407c-94fc-2592b3e47842`。
- **本地**：`npx nuxt prepare` + `NODE_ENV=production npm run build` exit 0（Σ 1.15 MB / 371 kB gzip）；`db:migrate:local` 5 commands（`0013_v9_privacy.sql` ✅，d1_migrations 12）；`db:seed:local` exit 0；`wrangler deploy --dry-run` exit 0。`wrangler dev` 端到端 `verify.mjs` 21 PASS / 0 FAIL：注册非法头像 422、预设头像 200（avatar-3）；新账号 GET /api/conversations 返回虚拟项 `id=-1` `is_virtual:true` `pair_key 1:<uid>`；POST /api/conversations 201 建真实会话、发消息 201、列表项变 `is_virtual:false`；GET/POST /api/me/privacy 正常、非布尔 400 `show_profile 需为布尔值`；profile 非法头像 422 / 预设 200；匿名名片 `privacy.show_profile=false` 且 bio/signature 为空；`show_diaries=false` 后匿名读该日记 404、`/api/diaries?authorId=<uid>` 返回 []、public-feed 仍含 resource/work。
- **远程**：D1 备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v9/zelm-study-room-before-v9.sql`（38714 字节 / 464 行 / 130 INSERT）；`migrations list --remote` 仅差 `0013_v9_privacy.sql` → apply 成功（5 commands）；重灌 `seeds/seed.sql`；`npm run deploy` exit 0（Total Upload 1709.10 KiB / gzip 371.96 KiB）。
- **线上复验**（`online.mjs` 27 项 26 PASS，唯一 FAIL 为脚本用错密码试登站长，非产品问题）：公开路由 /、/tools、/community、/study-room/life、/study-room/resources、/study-room/works、/chat 200；/login、/register、/tree-holes、/time-capsules 404；`/api/public-feed`、`/api/tool-shortcuts`、`/api/users/1` 200；线上注册测试账号 id=15（avatar-3）→ 虚拟会话 peer=1 → POST /api/conversations 201 → 发消息 201；privacy 默认四 true、POST 200、非布尔 400；线上建公开日记 → 关 `show_diaries` 后匿名 404；匿名名片 `show_profile=false` 且 bio=''；profile 非法头像 422 / 预设 avatar-6 200。测试账号及数据已清（messages/conversation_members/conversations/diaries/resources/works/posts/friendships/sessions/attachments/users 11 条 SQL），清理后 `/api/users/15` 404、`/api/public-feed` items []、`/api/diaries?authorId=15` []、核心页面 200。
- **未做**：五档视口 / console / hydration 的 headless 浏览器复测本轮未重跑。

## 0. v8 验收结论（本地 + 线上，2026-12-25）

- **通过**。v8（昵称+密码登录 / 注册昵称+密码+确认密码、去六个空间页大标题与描述、生活记录跳转下移、删除改邮箱与人机验证入口）已上线：Version ID `3e7a7fab-c725-407c-94fc-2592b3e47842`，回滚点 v7 `4ab20e10-eac7-4a00-9493-a54a6976ec72`。
- 本地：`0012_v8_nickname_unique.sql` 应用成功；`nuxt prepare` + `NODE_ENV=production npm run build` exit 0（1.14 MB / 366 kB gzip）；`wrangler deploy --dry-run` exit 0。
- 远程：D1 备份 `zelm-d1-backup-v8`，apply 0012，`npm run deploy` exit 0。
- 线上复验：/ /tools /community /study-room/life /study-room/resources /study-room/works /chat /settings 200 且 h1 为空；/login /register 404；昵称登录 200、旧邮箱请求 422；注册两次密码不一致 422、重名 409、成功 200 且自动与站长互为好友；测试账号已清理（users=4）。
- 未重跑：五档视口零滚动、console/hydration 断言（与 v7 同）。

## 0. v7 验收结论（本地 + 线上，2026-12-25）

**通过**。v7 把「更换邮箱」由 Resend 邮件验证码改为图形验证码人机验证，并取消邮箱验证（D-045）：新增 `migrations/0011_v7_email_captcha.sql`（`human_checks` 表 + `idx_human_checks_expires`，表数 28 → 29，本地 / 远程均已应用）；新增 `server/utils/captcha.ts`（`createCaptcha` / `verifyCaptcha`：4 位字母数字、不区分大小写、SHA-256 入库、10 分钟有效、最多 5 次尝试、通过即消费，SVG 132×44 base64 用 `TextEncoder` + `toBase64Utf8` 避免 Worker `btoa` 中文报错）、`server/api/captcha.get.ts`（公开，30/min/IP）；`server/api/me/email.post.ts` 改收 `{ new_email, captcha_id, captcha_code }`（10/15min/账号），错误口径：缺 `captcha_id` 422「请先完成人机验证」、格式 422「验证码为 4 位字母或数字」、失效 422「人机验证已失效，请刷新后重试」、过期 422「人机验证已过期，请刷新后重试」、次数过多 429「尝试次数过多，请刷新后重试」、错码 422「人机验证不正确」、占用 409「该邮箱已被占用」；`server/api/me/email-code.post.ts` 已删除（线上 405）；`pages/settings/index.vue` 更换邮箱卡改图形验证码（`#settings-email-new` + 可点击刷新的 SVG 图片 + `#settings-email-captcha` maxlength 4 + 提交按钮，成功/失败后刷新，挂载预取）；`api-readonly.ts` 移除 email-code 行；`rate-limit.ts` 移除旧发码 / 验证规则，新增 `captcha:issue` 30/min/IP 与 `me:email-change` 10/15min/账号；`server/utils/resend.ts` 保留但无调用方。

- **版本**：构建 `NODE_ENV=production npm run build` exit 0（1.15 MB / 371 kB gzip）；首次部署 `15da4227-7cbd-4028-b4ce-d7f196283925`（`GET /api/captcha` 500）→ 修复 SVG 中文 base64 → 二次部署 **Version ID `4ab20e10-eac7-4a00-9493-a54a6976ec72`**；回滚点 v6 `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`。
- **远程 D1**：备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v7/zelm-study-room-before-v7.sql`（32472 字节 / 107 INSERT）；`migrations list --remote` 仅差 `0011` → apply 成功（3 commands）；未重灌 seed（保留用户数据）；本地表 29 张。
- **线上复验**：`GET /api/captcha` 200（id / image / expiresInSeconds，SVG base64 解出 4 字符）；user1@example.com 登录 → 错码 422「人机验证不正确」→ 正确码改邮箱 v7test@example.com 200 → 复用同一 captcha 422「人机验证已失效，请刷新后重试」→ 新码改回 user1@example.com 200；`POST /api/me/email-code` 405；`/`、`/settings`、`/api/tool-shortcuts`、`/api/public-feed`、`/community`、`/study-room/life` 均 200。
- **未做**：五档视口 / console / hydration 的 headless 浏览器复测未在 v7 轮重跑；v6 遗留的 Supabase Storage 配置已在 v7 前补齐并实测（上传 / 公共 URL / 删除均 200）。

## 0. v6 验收结论（本地 + 线上，2026-12-25）

**通过**。v6 把 9 组改造与新增（头部精简、首页双 CTA、生活记录只有一本书、公共空间重做、弹窗居中、附件上传与迁移 0010、站长推荐快捷网页、默认好友回归、遗留 503 口径）一次性落地并统一覆盖部署（Version ID `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`，回滚点 `7a8acb3c-2273-4676-abaa-d356428c42f6`），详见 DECISIONS D-044。

- **头部精简**：`AppHeader.vue` 删「更多」下拉整块、全屏按钮、浅薄荷主题 span 与脚本，右侧只留 `AppUserMenu` + `AppMobileNav`；`constants/nav.ts` `userMenuItems(isAdmin)` 只返回 通知 / 我的 / 设置 / 管理后台（owner|admin），无 `moreMenuItems`；`AppMobileNav.vue` 删「更多」分组标题。线上首页无「更多 / 全屏 / 浅薄荷主题」「研友自习室」文字。
- **首页双 CTA**：`HomeHero.vue` 已登录 → `/study-room/life`，未登录 → `openAuthDialog('login', ROUTES.life)`。
- **生活记录只有一本书**：`pages/study-room/life/index.vue` 唯一 `BookViewer`；`create-label` 文案改「登录后写日记」「点书页写日记」，全站页面文本无「写一篇」；`BookViewer` 页码/日期跳转保留。
- **公共空间**：`constants/community.ts` `POST_TAB_KEYS = ['latest','hot','public','mine']`（删 `postSection* / following / sameSchool`）；`queries/posts.ts` `POST_SORTS = ['latest','hot']`、`setPostPinned`、`POST_SELECT` 含 `pinned`、`orderSql` 按 `pinned DESC, like_count+comment_count DESC` / `pinned DESC, created_at DESC`；`server/api/posts/[id]/pin.post.ts`（仅 owner，403「只有站长可以置顶帖子」）；`components/PostCard.vue` 置顶徽标；`pages/community/index.vue` 真页码分页（`page` 查询参数、`nav aria-label="分页"`、无「加载更多」）+ 四 tab；`pages/community/new.vue` 删分区单选、`tags: []`、正文附件；`pages/community/[id].vue` 正文附件与 owner 置顶按钮。
- **弹窗居中**：`AuthDialog.vue` `items-center`；`ContentEditorDialog.vue` `max-h-[calc(100vh-2rem)]` + `items-center`。
- **附件上传（迁移 0010）**：`migrations/0010_v6.sql` 8 commands（`posts.pinned` + `idx_posts_pinned_created`、`attachments`、`tool_shortcuts`）；`server/utils/supabaseStorage.ts`（原生 fetch、`event.context.cloudflare.env` 优先 `process.env`、`zelm-attachments` 默认桶、未配置 503「存储服务尚未配置，请联系站长」）、`server/utils/attachmentRules.ts`（5MB、15 种 MIME、魔数校验、`kind` `avatar|diary|resource|work|post`）、`POST /api/attachments`、`DELETE /api/attachments/:id`（本人或 owner）；`composables/useAttachmentUpload.ts`（图片 >400KB 压缩、XHR 进度）；`utils/attachments.ts`（正文末尾 `![name](url)` / `[name](url)` 标记行，`parseContentAttachments` / `appendAttachmentMarkers`）；`AttachmentDropzone.vue` / `ContentAttachments.vue` 接入 `ContentEditorDialog` / `DiaryDetail` / `BookPage` / `WorkDetail` / `community/new` / `community/[id]` / `settings`（「从电脑选择头像」）；`api-readonly.ts` 登记 attachments / tool-shortcuts / posts pin；`rate-limit.ts` 登记 `attachments:upload` 20/10min、`attachments:delete` 30/10min、`posts:pin` 60/10min、`tool-shortcuts:write` 60/10min。
- **站长推荐快捷网页**：`queries/toolShortcuts.ts` + `server/utils/shortcutRules.ts`（标题 1–30、`https?://` 链接 ≤500、sortOrder 0–9999）+ `GET /api/tool-shortcuts`（公开）/ `POST` / `PUT /:id` / `DELETE /:id`（仅 owner）；`pages/tools/index.vue`「站长推荐」区（外链 `target=_blank rel="noopener noreferrer"`），owner 增删改表单，非 owner 空态「站长还没有添加推荐网页。」。
- **default 好友回归**：`server/api/auth/register.post.ts` 注册后 `INSERT OR IGNORE friendships (1, newId)`（`newId !== 1`，try/catch）；线上注册临时账号 id=13 后 `GET /api/friends` 返回 `[1]`。
- **验证数字**：本地 `npm run db:migrate:local`「No migrations to apply」且 `attachments` / `tool_shortcuts` 两表存在、`d1_migrations` count=11；`npm run db:seed:local` exit 0；`npx nuxt prepare` 成功；`NODE_ENV=production npm run build` exit 0（`.output` 1.15 MB / 371 kB gzip；首构建报 `Cannot resolve "../utils/db" from "server/api/tool-shortcuts/index.get.ts"` 已修）；`wrangler deploy --dry-run` exit 0。
- **远程 D1**：备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v6/zelm-study-room-before-v6.sql`（30321 字节 / 399 行 / 95 INSERT）；`migrations list --remote` 仅差 `0010_v6.sql` → apply 成功（8 commands）；重灌 `seeds/seed.sql` → u=4 d=0 r=0 w=0 p=3（pinned=0）att=0 sc=0 fr=5 s=0、site_config 10 键、nav.items 7 项、announcements active 0。
- **线上复验**：200——`/`、`/tools` 与 6 子页、`/community`（`?tab=hot` / `?tab=public`）、`/community/1`、`/study-room/life`、`/study-room/resources`、`/study-room/works`、`/api/public-feed`、`/api/tool-shortcuts`、`/api/announcements`、`/api/posts?tab=latest`、`/api/posts?sort=hot`；404——`/tree-holes` `/time-capsules` `/login` `/register` `/nope-404`、`GET /api/attachments`；权限——匿名写 401、user1 置顶 403、user1 快捷网页写 403、user1 上传 503「存储服务尚未配置，请联系站长」（未配置 Supabase）；测试账号 id=13 已清并重灌远程 seed。
- **未做**：五档视口 / console / hydration 的 headless 浏览器复测本轮未在线上重跑；Supabase Storage 需用户配三项后复验真实上传；Resend 两项未配（改邮箱 503）。

## 0. v5 验收结论（本地 + 线上，2026-12-24）

**通过**。v5 把 7 条改造与站长 Zelm / 默认好友一次性落地并统一覆盖部署（Version ID `7a8acb3c-2273-4676-abaa-d356428c42f6`，回滚点 `9e94d060-b69b-4888-8f80-83a4d583b09f`）（详见 DECISIONS D-043）。

- **站长与默认好友**：`seeds/seed.sql:74` 站长 id=1 昵称 `Zelm`，密码哈希由 `OWNER_INITIAL_PASSWORD` 注入生成（PBKDF2-SHA256 / 100000 / 16 字节盐；新通过旧失败自检）；`friendships` 5 行 `(1,2)(1,3)(1,4)(2,3)(2,4)`；`server/api/auth/register.post.ts` 新注册自动 `INSERT OR IGNORE friendships (1, newId)`（`newId !== 1`，try/catch 吞错，无 friend_requests/通知）；线上注册临时用户（id 12）后其 `/api/friends` 含 Zelm。
- **取消时光胶囊与情绪树洞**：`pages/time-capsules/`、`pages/tree-holes/`、`queries/{capsules,treeHoles}.ts`、`components/{CapsuleCard,TreeHoleCard}.vue`、`server/api/{time-capsules,tree-holes}/`、`middleware/guest.ts` 均删除；`constants/nav.ts` 两个「更多」项与 `icon: 'capsule'|'tree'`、`constants/routes.ts` 对应路由与 AUTH_META 项、`constants/profile.ts` CAPSULE_*/TREE_HOLE_*、`constants/states.ts` TC-1/TH-1 已删；`constants/admin.ts` 与 `queries/admin.ts` 内容管理收敛为 `posts | comments`，`types/content.ts` AdminContentType 同步、删 CapsuleItem/TreeHoleItem/TreeHoleReplyItem；`server/middleware/api-readonly.ts` 去三条写路由登记；`/time-capsules` `/tree-holes` 线上 404；`time_capsules` `tree_holes` 表保留（seed 示例 INSERT 清零，DELETE 保留）。现役代码「时光胶囊」「情绪树洞」及 `capsule` / `treeHole` 标识符 0 命中。
- **登录 / 注册改弹窗**：`composables/useAuthDialog.ts`（`useAuthDialogState` / `openAuthDialog(mode, redirect, notice)` / `closeAuthDialog` / `switchAuthDialogMode`）+ `components/AuthDialog.vue`（Teleport body、role=dialog aria-modal、登录/注册 tablist、`#auth-nickname/#auth-email/#auth-password`、校验、Esc 关闭、Tab 焦点循环、焦点归还、成功 `safeRedirectPath` 跳转或受保护路径 reload、`notice` 提示条）；`layouts/default.vue` 挂载一次；删 `pages/login.vue` `pages/register.vue` 与 `middleware/guest.ts`、`constants/routes.ts` `AUTH_ROUTES`/`GUEST_ONLY_PATTERNS`/`isGuestOnlyPath`/`loginRedirectPath`（新增 `safeRedirectPath`）；`middleware/auth.ts` 未登录 `openAuthDialog('login', to.fullPath); return` 留在当前页；触发点 `AppUserMenu.vue`、`HomeHero.vue`、设置改密后、community / 详情 / 三列表页 / 名片页全部改弹窗；未登录也渲染受保护页（life/notifications/me/badges/admin content/users 客户端短路请求），不再 SSR 404/401 出错页。线上：`/login` `/register` 404；匿名 `/chat /settings /me /notifications /community/new /admin` 200 且含 auth-dialog；URL 不变。
- **首页单屏**：`pages/index.vue` 只渲 `HomeHero` 一屏（删 screen/go/panel0/panel1/触摸/键盘/圆点/下一屏）；`components/HomeComingSoon.vue` 删除；`assets/css/tokens.css` `.home-deck/.home-track/.home-panel` 简化为 `.home-deck { width: 100% }`；保留 slogan 随机、倒计时、公告/在线人数/最近生活记录 0、五档视口零纵向滚动（375×667 / 768×1024 / 1024×768 / 1280×800 / 1440×900）。
- **生活记录页直接是书 + 删每日打卡**：`pages/study-room/life/index.vue` 重写为直接渲染 `BookViewer`（双页书本、默认第一页），点书页或「写一篇」打开 `ContentEditorDialog`（`BookViewer.vue` 新增 `createLabel` prop / `create` emit / `onBookClick` 排除 a/button/input/textarea/select/label）；未登录渲染空书 + `createLabel`「登录后写一篇」→ 弹窗；保留作者操作（编辑 / 切换公开 / 删除）；删 `CheckinBoard.vue` `CheckinOverview.vue` `CheckinDuration.vue` `SkeletonCheckinBoard.vue` `DiaryListView.vue`、`queries/checkins.ts`、`server/api/checkins.get.ts`、`server/api/checkin-items.get.ts`、`queries/index.ts` 导出、`types/content.ts` Checkin* 类型与 `UserStats.checkin_days`、`queries/profiles.ts` 打卡统计、`StatsGrid.vue` 打卡项（3 列）、`BadgeCard.vue` checkin_streak 分支、`constants/states.ts` L-2/L-3 空态；`seeds/seed.sql` 清 checkins/checkin_items 示例 INSERT；日记详情 `/study-room/life/:slug` 与公开内容 tab 不受影响。
- **公共空间分类**：`constants/community.ts` `POST_SECTION_OPTIONS = ['学习','娱乐','生活','交流']`；`pages/community/new.vue` 分区单选与 tags 写入同步；seed 帖子 tags 改 `["交流","使用说明"]` / `["学习","求助"]` / `["学习","进度"]`；`posts` 表结构不动；公共空间 6 tab 不动。
- **聊天搜索加好友**：新增 `queries/users.ts` `searchUsersForFriend` + `server/api/users/search.get.ts`（q 空 400、slice 20、requireUser）；返回字段仅 `id/nickname/avatar_url/signature/relation`（无邮箱 / 密码）；排除自己、双向黑名单、待处理与已是好友分别 relation `pending` / `friend`、站长 id=1 排前、LIMIT 10；`pages/chat/index.vue` 顶部搜索框 `#chat-user-search`（300ms 防抖），结果按钮「加好友」走 `POST /api/friend-requests`，已为好友 / 已申请 不重复发；`server/middleware/rate-limit.ts` 新增 `users:search` 30/min/uid。
- **工具拆页**：`pages/tools/index.vue` 改 6 卡窗格；新增 `pages/tools/{pomodoro,stopwatch,todo,week-plan,breathing,countdown}.vue`（顶部「返回工具」）；`composables/useToolStore.ts` 统一封装（键 `dsh_tools:{userId|guest}:{tool}`、`useToolPrefix`、`useToolStore<T>`、`toolUid`、`fmtClock`、类型与 `WEEK_DAYS`）；倒计时页读 `site_config['home.countdown.date']`（默认 2027-12-18）；`pages/tools/breathing.vue` 曾误引用符号导致 500，已删并复验 200。
- **验证数字**：本地 `nuxt prepare` + `NODE_ENV=production nuxt build` exit 0（1.11 MB / 355 kB gzip）；`wrangler deploy --dry-run` exit 0；本地 E2E 50 PASS / 0 FAIL（含 `/tools` 6 子页 200、`/api/users/search` 未登录 401、无邮箱泄露、空 q 400、Zelm relation=friend、注册 A 后 `/api/friends` 含 Zelm）；本地 Edge CDP：五档视口零纵向滚动 + 单 deck、1280 导航 7 项无溢出、点登录弹窗 URL 不变、Esc 关闭、anon /chat 弹窗、弹窗登录 user1 成功、点书 / 写一篇打开编辑弹窗、/chat 搜索「小满」→「已是好友」、/community/new 含四分类、`/settings` 含修改密码、console error 0；线上 live.mjs 30 PASS / 1 FAIL（FAIL 为测试口径：SSR 文本 home-deck 命中 2 次系 hydration payload 重复，实为单 deck）；线上注册临时用户 id 12 后清理。
- **本地与远程数据**：本地与远程 D1 均重灌 v5 seed：users 4（id1 Zelm / 阿柚 / 小满 / 南栀）、sessions 0、rate_limits 0、email_verify_codes 0、friendships 5、posts 3、diaries/resources/works 0、checkins/time_capsules/tree_holes 0、announcements active 0、site_config 10 键、nav.items 7 项含 tools、home.countdown.date 2027-12-18。
- **备份与令牌**：远程备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v5/zelm-study-room-before-v5.sql`（34793 字节 / 427 行 / 123 INSERT）；全仓 `cfat_` grep 0；新密码明文 0 命中文档 / 仓库 / 记忆（本轮未拿到 `OWNER_INITIAL_PASSWORD` 明文，沿用上一轮生成哈希）。

## 0a. v4 验收结论（历史，本地 + 线上）

**通过**。v4 全部改动落地，本地验收通过，并已于 2026-12-24 覆盖部署到线上（Version ID `9e94d060-b69b-4888-8f80-83a4d583b09f`，回滚点 `87a18f81-d98d-458f-95d7-489b0c0f2ac0`），线上复验与三条追加断言全部通过。

- **导航与品牌**：主导航 7 项（首页 / 生活记录 / 资料库 / 项目作品 / 公共空间 / 聊天 / 工具），`/tools` 新增；断点 `xl`（1024 宽显示移动端菜单，1280 起主导航一行 7 项、scrollWidth = clientWidth 无溢出）；首页 emoji（🔥⚡✨💖）0 命中。
- **站点配置收敛**：`site_config` 白名单删 `home.hero.title` / `footer.note` / `online.fallback` / `community.recommend.rule`（seed 9 键）；`SiteConfig` 类型、`queries/site-config.ts`、`server/api/admin/site-config`、`SiteConfigForm.vue`、`constants/admin.ts`、`types/content.ts` 同步。
- **首页一屏化**：五档视口实测零纵向滚动（375×667 / 768×1024 / 1024×768 / 1280×800 / 1440×900，scrollHeight = innerHeight，scrollWidth = innerWidth）；分屏切换（键盘 ArrowRight → track translateX -1024px，屏 2「敬请期待」）；已移除公告卡、功能图标行、在线人数胶囊、最新日记、`LatestDiaries`/`HomeFeatureStrip`/`HomeOnlinePill` 三组件文件；页脚极简为一行 ©。
- **工具页 `/tools`**：6 个工具（番茄钟、正计时、待办、周计划、4-7-8 呼吸、考研倒计时卡），数据存 `localStorage` 键 `dsh_tools:{userId|guest}:*`，SSR 渲染无乱码。
- **三列表页只留我的空间**：`pages/study-room/{life,resources,works}/index.vue` 仅 `scope=mine`；未登录显示登录引导；`ContentScopeTabs.vue` 已删除；空态文案更新为「我的空间还没有日记 / 资料 / 项目作品」。
- **公共空间「公开内容」tab**：`queries/publicFeed.ts` + `GET /api/public-feed`（三表 `published=1 AND is_public=1` UNION ALL 分页，排除私密）；`constants/community.ts` 6 tab 含 `public`；`pages/community/index.vue` 按 kind 渲染 DiaryCard / WorkCard / ResourceList；公告卡不再渲染；发帖四版块（政治 / 英语 / 数学 / 专业课）。
- **资料库四科目（迁移 0009）**：`migrations/0009_v4_resource_subjects.sql` 本地 apply 成功；表结构 subject CHECK IN ('politics','english','math','major')、`json_valid(tags)`、`user_id` FK、`is_public`、4 索引；映射 stats→math、cs408→major；API 对 `subject=stats` 返回 400。
- **书本摊开双页**：`BookViewer.vue` / `BookPage.vue` 重写；1440×900 实测 `.book-leaf--left`/`.book-leaf--right` 存在、作者操作按钮左右各一组 [编辑, 设为私有, 删除]、控制条「上一页 / 第 1 / 4 页 · 公开日记 / 下一页」、右页链接指向下一本；降级分支 `.book-fallback` 保留；SSR 不渲染双页（enhanced 由 matchMedia 客户端判定）属预期。
- **验证数字**：API E2E 31 PASS / 2 FAIL（2 FAIL 均为 SSR 断言双页 DOM 的测试口径问题，客户端已实测通过）；浏览器 E2E 全过、console error 0；`nuxt prepare` + `NODE_ENV=production npm run build` exit 0（1.19 MB / 371 kB gzip）；`wrangler deploy --dry-run` exit 0；§5.3 内联 style 0 命中；现役代码 `stats`/`cs408` 科目枚举 0 命中。
- **本地数据**：本地 D1 已 apply 0009 并重灌 seed（resources 0 / diaries 0 / works 0 / users 4 / 公告 active 0）。

## 1. 验收结论（v3 历史，线上现状）

**通过（本地 + 线上）**。v3 V1–V5 全部落地，v2 既有功能回归通过：

- **V1 品牌与导航**：品牌 Zelm Postgraduate Room 定稿（界面「研友自习室」0 命中、💖 0 命中）；导航 6 项（首页 / 生活记录 / 资料库 / 项目作品 / 公共空间 / 聊天），无好友；`/friends` 404 且站内无链接；`/study-room/works` 显示名改「项目作品」（URL 不变）；黑名单搬入设置页「账号安全 → 黑名单」（列表 + 解除，名片页拉黑保留）；OG meta 就位；seed 定稿（site.title、6 项 nav、2 条公告）。
- **V2 三类内容个人空间**：迁移 0006（diaries / resources / works 各加 `user_id` 与 `is_public`，历史行回填 1）；三页「我的空间 / 公开广场」双视图；`scope=mine` 含草稿 / 私有且未登录 401；匿名公开广场仅 `published=1 AND is_public=1`，草稿 / 私有详情匿名 404；创建 / 更新 / 删除归属校验（非作者 403）。
- **V3 私信放开 + replace + 限流**：私信对任意同学开放（非好友建会话 201、发消息 201）；被拉黑后发消息 403「你们之间存在拉黑关系」、建会话 403；全站跳转 `replace`（Edge CDP 实测 history.length 不增长，back 到 about:blank）；迁移 0007 `rate_limits` + `server/middleware/rate-limit.ts`（注册 / 登录 / 发帖 / 会话 / 消息 / 改密 / 发码 / 验码），超限 429 + `Retry-After`，窗口过期恢复。
- **V4 账号安全**：改密码（旧密码错 422、弱密码 422、相同 422；成功后删除该用户全部会话 + 清 cookie，旧会话与其他设备会话均 401，旧密码登录 401）；改邮箱（Resend 6 位码 10 分钟有效、作废旧码、错码 422、过期 422、重复使用 422、占用 409、连错 5 次后 429、成功后不轮换会话；未配置 Resend 时 503「邮件服务尚未配置，请联系站长」）；8 个预设 SVG 头像渲染并可选可保存。
- **V5 部署**：远程 D1 补迁移 0006–0008 + v3 seed；build exit 0；deploy 成功（Version ID `87a18f81…`）；线上路由 / API E2E / 浏览器 E2E 复验通过。
- `§5.3` grep 仅 `BookViewer.vue` 历史豁免；页面 / 组件 `getDb` / `.prepare` 0 命中；依赖仍仅 `nuxt`、`@nuxtjs/tailwindcss`、`tailwindcss`；console error 0、hydration 0。

> 历史遗留（v3 V1–V5 当时状态，见 §6 与 §0d–§0f 更新）：公告管理后台、通知分页、勋章自动发放、举报审核与数据看板已于阶段 6 / F1–F4 本地补齐；当时仍存：私信无 WebSocket、注册不做邮箱验证、`public/images` 与 `public/files` 无真实内容；线上站长初始密码与演示账号待用户自行处理。

## 2. 需求逐条核对（v3 V1–V5 对照任务书与 docs/PROJECT_BRIEF.md §2 / §4）

| 阶段 | 验收点 | 结果 |
| --- | --- | --- |
| V1 品牌 | 界面「研友自习室」0 命中（docs 历史除外）；💖 0 命中；`site.title` = Zelm Postgraduate Room | 通过 |
| V1 导航 | 6 项主导航（首页 / 生活记录 / 资料库 / 项目作品 / 公共空间 / 聊天），无好友；`PRIMARY_NAV_KEYS` 与 seed `nav.items` 一致 | 通过 |
| V1 作品改名 | `/study-room/works` 显示「项目作品」，URL 不变，详情正常 | 通过 |
| V1 /friends 下线 | `pages/friends/index.vue` 已删；`/friends` 404；站内无指向 /friends 的链接；`/api/friends`、`/api/friend-requests`、`/api/blacklist` 保留 | 通过 |
| V1 黑名单 | `/settings` 账号安全 → 黑名单：列表（BlacklistItem）+ 解除拉黑二次确认 + 空态；名片页拉黑保留 | 通过 |
| V1 OG meta | `og:title` / `og:description` / `og:type=website` / `og:url` 就位（og:image 留注释） | 通过 |
| V1 seed | 仅改值：site.title、nav.items（6 项）、公告「欢迎来到 Zelm Postgraduate Room」「考试季小提示」；表结构 / 迁移未动 | 通过 |
| V2 迁移 | `migrations/0006_v3_content_ownership.sql`：三表加 `user_id`（REFERENCES users ON DELETE CASCADE）+ `is_public`（DEFAULT 0）+ 6 个索引；历史行回填 1 | 通过（本地 + 远程 applied） |
| V2 我的空间 | 登录用户默认「我的空间」（含草稿 / 私有，徽标 + 编辑 / 切换公开 / 删除）；`?scope=mine` 仅本人全部内容 | 通过（API + 浏览器） |
| V2 公开广场 | 未登录默认「公开广场」；仅 `published=1 AND is_public=1`；草稿 / 私有详情匿名 404；`?limit=N` 首页公开精选 | 通过 |
| V2 CRUD | `POST /api/diaries|resources|works`、`PUT /api/diaries/:slug|resources/:id|works/:slug`、`DELETE /api/…`；未登录 401、非作者 403、不存在 404；可单独切 `is_public` / `published` | 通过 |
| V3 私信放开 | 非好友建会话 201、发消息 201；`getOrCreateConversation` 只检黑名单；`POST /api/conversations` 不再返回 not_friends | 通过（本地 + 线上） |
| V3 拉黑拦截 | 被拉黑后发消息 403「你们之间存在拉黑关系」、建会话 403；页面 `role=alert` 提示 | 通过 |
| V3 replace | `AppSmartLink` 透传 replace prop；11 文件 `<NuxtLink replace>`；`navigateTo(..., { replace: true })`；`router.replace`；Edge 实测 history.length 不增长、back 到 about:blank | 通过 |
| V3 限流 | `migrations/0007_v3_rate_limit.sql` `rate_limits` + `server/utils/rate-limit.ts` + `server/middleware/rate-limit.ts`：register 5/h/IP、login 10/15min/IP+账号、posts 20/10min/uid、conversations/messages 30/min/uid+20/min/IP、me:password 5/15min/uid、me:email-code 5/h/uid+10/h/IP、me:email-verify 10/15min/uid；超限 429 + Retry-After；窗口拨回后恢复 | 通过（本地 + 线上） |
| V4 改密码 | `POST /api/me/password`：旧密码错 422「当前密码不正确」、弱密码 422、新旧相同 422；成功 200 清 cookie、`DELETE FROM sessions WHERE user_id=?`，旧会话 / 其他设备 401，旧密码登录 401，新密码 200；设置页表单 + 显示 / 隐藏切换 + 成功跳 `/login?notice=密码已修改，请重新登录` | 通过（API + 浏览器 + 线上） |
| V4 改邮箱 | `migrations/0008_v3_email_verify.sql` `email_verify_codes`；`server/utils/resend.ts`（未配置 503）；`POST /api/me/email-code`（格式 422 / 相同 422 / 占用 409 / 作废旧码 / 6 位码 hash 存储 / 10 分钟 / 60 秒重发倒计时）；`POST /api/me/email`（无码 422 / 过期 422 / 错码 422 累计 5 次 429 / 占用 409 / 成功后不轮换会话）；mock Resend 全流程通过 | 通过（本地 mock Resend；线上未配置 503） |
| V4 预设头像 | 8 个手写 SVG `public/images/avatars/avatar-1..8.svg`（96×96）；设置页 8 个按钮（aria-pressed、选中态）、点击写入 `avatar_url`、保存后 /me 渲染、站内路径与 https URL 仍可用 | 通过（浏览器 + 线上 200） |
| V4 中间件登记 | `api-readonly.ts` 登记三 POST（PUT 仍 405 且 Allow 含 POST）；`rate-limit.ts` 三档（未登录直接 return，由处理器 401） | 通过 |
| V5 部署 | 远程 D1 迁移 0006–0008 applied；远程 seed（rows_written 434，num_tables 27）；build / dry-run / deploy exit 0；Version ID `87a18f81-d98d-458f-95d7-489b0c0f2ac0` | 通过 |
| 回归（v2） | 公共空间 / 通知 / 时光胶囊 / 情绪树洞 / 勋章墙 / 管理后台权限差 / 公告卡 / 404 错误页 | 通过（R10 终验记录保留见附录） |
| 明确排除项 | 支付 / 会员、App / 小程序、Web Font、第三方 OAuth / 短信、WebSocket、文件上传、群聊 / 音视频、全文搜索 / 推荐算法、导出 / 多语言、新增依赖 | 均未引入（通过） |
| v4 导航 7 项 | PRIMARY_NAV_KEYS / DEFAULT_NAV_ITEMS / seed nav.items 均为 7 项含 tools；1280 宽无溢出；1024 用移动端菜单 | 通过 |
| v4 站点配置 | 删除 4 个键的读写；SiteConfigForm 同步；seed 9 键 | 通过 |
| v4 首页一屏 | 五档视口零纵向滚动；公告卡/功能行/在线胶囊/最新日记移除；分屏与键盘切换正常 | 通过 |
| v4 工具页 | /tools 6 工具渲染；localStorage 键按用户隔离；无乱码 | 通过 |
| v4 三列表页 | 仅我的空间 + 未登录引导；ContentScopeTabs 删除；空态文案更新 | 通过 |
| v4 公开内容 tab | /api/public-feed 聚合三表且排除私密；6 tab；按 kind 渲染 | 通过 |
| v4 资料四科 | 迁移 0009 本地 applied；subject CHECK 四类；stats 400；映射正确 | 通过 |
| v4 书本双页 | 摊开双页 + 作者操作在书页 + 控制条 + 降级分支 | 通过（客户端） |
| v4 构建 | prepare + build exit 0（1.19MB/371kB）；deploy --dry-run exit 0；§5.3 0 命中 | 通过 |

## 3. 硬门槛复验（v3）

### 3.1 换主题 ≤ 2 文件

设计 token 全部集中在 `assets/css/tokens.css`，Tailwind 只在 `tailwind.config.ts` 做语义映射；v3 未改 token。换主题只改 tokens.css（+ 可选 tailwind 映射）。

### 3.2 §5.3 强制 grep（pages / components）

| 检查项 | 结果 |
| --- | --- |
| 十六进制颜色 `#[0-9a-fA-F]{3,8}` | 0 命中 |
| `rgb(` / `hsl(` | 0 命中 |
| `box-shadow:` | 0 命中 |
| `style="`（`Book*` 除外） | 仅 `components/BookViewer.vue:154` 一处 `:style="index < current ? { '--book-page-rotate': '-180deg' } : undefined"`（既有 3D 翻页变量，历史豁免） |
| 页面 / 组件直接 DB 访问（`getDb` / `.prepare` / `D1Database`） | 0 命中 |
| 界面「研友自习室」 | 0 命中（docs/DECISIONS 历史记录除外） |
| 界面 💖 | 0 命中 |
| 研究生 / graduate 残留 | 仅 `composables/useSiteConfig.ts` `LEGACY_TITLES`（旧站名归一展示）与工程标识 `zelm-postgraduate-study-room`；页面文案 0 命中 |

### 3.3 对比度（tokens.css 实测，WCAG 2.1 AA；v3 未改 token，沿用 v2 R10 实测）

| 前景 / 背景 | 比值 | 要求 | 结论 |
| --- | --- | --- | --- |
| ink / paper | 14.88 | ≥ 4.5 | 通过 |
| ink / surface | 15.73 | ≥ 4.5 | 通过 |
| ink-soft / paper | 7.17 | ≥ 4.5 | 通过 |
| ink-soft / surface | 7.58 | ≥ 4.5 | 通过 |
| ink-faint / paper | 5.23 | ≥ 4.5 | 通过 |
| accent / paper | 5.10 | ≥ 4.5 | 通过 |
| accent / surface | 5.39 | ≥ 4.5 | 通过 |
| surface / accent（主按钮文字） | 5.39 | ≥ 4.5 | 通过 |
| accent / accent-soft | 4.72 | ≥ 4.5 | 通过 |
| accent / surface-muted | 4.81 | ≥ 4.5 | 通过 |
| border-strong / paper | 4.42 | ≥ 3（非文本 UI） | 通过 |
| border-strong / surface | 4.68 | ≥ 3 | 通过 |
| danger / paper | 5.39 | ≥ 4.5 | 通过 |
| danger / surface | 5.70 | ≥ 4.5 | 通过 |
| surface / danger（危险按钮文字） | 5.70 | ≥ 4.5 | 通过 |
| coral-text / paper | 5.67 | ≥ 4.5 | 通过 |
| coral-text / surface | 6.00 | ≥ 4.5 | 通过 |
| ink / accent-soft | 13.77 | ≥ 4.5 | 通过 |

### 3.4 依赖

`package.json` 依赖仅 `nuxt`、`@nuxtjs/tailwindcss`、`tailwindcss`；Resend 走原生 fetch，未引邮件 SDK / ORM / UI 库 / Web Font / `@nuxt/image` / WebSocket。

## 4. v3 验收记录

### 4.1 本地 API 验证（Nuxt dev 3020 + 本地 D1）

- **V3 私信矩阵**：非好友建会话 / 发消息、拉黑后 403、解除后可再发、会话成员校验等 32 项通过（首轮 FAIL 系测试脚本账号会话超 30 次限流，单测第 31 次 429 Retry-After 35 符合预期）。
- **V3 限流**：register / login / posts / conversations / messages 各档 429 + Retry-After；窗口拨回 120s 后 201；GET / 405 不受限流；未登录不消耗额度。
- **V4 改密 / 改邮箱 / 限流**：三组脚本 22 + 21 + 22 项通过（未登录 401、PUT 405 且 Allow 含 POST、旧密码错 / 弱 / 相同 422、改密后旧会话与其他设备 401、旧密码登录 401、新密码 200；发码 200 且 mock 收到 from / to / 主题 / Bearer、错码 / 非 6 位 422、正确改邮箱 200、重复使用 422、旧邮箱登录 401、新邮箱 200、过期 422、重发后旧码 422、连错 5 次 429；改密 5 次后第 6 次 429 + Retry-After、发码账号 5 次 / IP 10 次、验码 10 次）。
- **V4 浏览器 E2E（Edge CDP，本地 dev 3020）**：23 PASS / 1 FAIL（FAIL 为故意 422 请求产生的 network log，非 JS 异常）：8 个预设头像按钮与图片加载、选中保存、/me 渲染、手填路径 / https URL、改密 UI 提示与跳转、改密后 /settings 回 /login、新密码 UI 登录、发码倒计时、mock 验证码改邮箱、只读邮箱显示新邮箱。
- **V3 浏览器历史栈**：登录后 history.length=2，站内点击全程不增长，back 到 about:blank；console error 0、hydration 0。

### 4.2 线上路由复验（https://luminae.dpdns.org，2026-12-23）

- 200：`/`、`/study-room/life`、`/study-room/resources`、`/study-room/works`、`/community`、`/community/1`、`/tree-holes`、`/u/2`、`/login`、`/register`、`/images/avatars/avatar-1..8.svg`。
- 404：`/friends`、`/community/9999`、`/u/99999`。
- 302 → 登录：`/me`、`/settings`、`/chat`、`/admin`（及 `/time-capsules`、`/me/badges`、`/notifications`）。

### 4.3 线上 API E2E（40 PASS / 5 FAIL，FAIL 均为脚本口径）

- 匿名 `/api/diaries|resources|works` 不含草稿 / 私有，草稿详情 404；注册 A/B/C 200；user1 登录；非好友建会话 201、发消息 201；B 拉黑 A 后 A 发消息 403、B 建会话 403。
- 改密：旧密码错 422、弱密码 422、成功 200；当前与其他设备会话 401；旧密码登录 401；新密码 200。
- 发码：`POST /api/me/email-code` 503「邮件服务尚未配置，请联系站长」（线上未配 Resend，符合预期）。
- 限流：改密第 6 次 429 + Retry-After；GET 不受限流；PUT 405。
- 权限：owner `/api/admin/users` 200、`/api/admin/site-config` 200；普通用户 403；未登录受限接口 401。
- 5 项 FAIL 说明：① 脚本创建日记未传 `date` 返回 400「日期格式不正确」，补 `date:'2026-12-23'` 后 6 项全通过（创建 201、`?scope=mine` 含新日记、详情 200、匿名 404）；② 改密第 5 次 422 因前序注册 / 登录共用 IP 已计入 `me:password:ip`，属预期 IP 维度；③ 线上 `GET /api/me/password` 为 404（dev 为 405），均不受限流。

### 4.4 线上浏览器 E2E（Edge CDP）

- 首页：hydration 完成、`<title>` 含 Zelm Postgraduate Room、无「研友自习室」、无 💖、公告卡「欢迎来到 Zelm Postgraduate Room」「考试季小提示」出现、导航 6 项无好友；首页 h1 为品牌名（HomeWordmark 固定品牌名；`home.hero.title` = 坐下来 存于 site_config，首页不渲染，属既有行为）。
- 点击「项目作品」→ `/study-room/works` 且 history.length 不增长；back 到 about:blank。
- UI 登录 user1 成功；`/settings` 含「修改密码」「更换邮箱」「黑名单」、8 个预设头像按钮且图片加载；`/chat` 标题与说明（任意同学可发私信，拉黑则不可）正常。
- JS exception 0、console.error 0、hydration 0；user1 访问 `/admin` 渲染 `error.vue`「页面暂时打不开」+ 预期 403 控制台记录（16 PASS / 1 FAIL，FAIL 即此项口径）。

### 4.5 三态机 / WCAG / 响应式

v3 未改布局壳与状态组件，沿用 v2 R10 终验结论（附录 A）；v3 新增的「我的空间 / 公开广场」两视图各自独立三态与请求（`useAsyncData` 分别 immediate），设置页新增表单含错误 / 成功反馈（`role=alert` / `role=status`）与 `aria-invalid`。

## 5. 决策一致性复核（D-001 ~ D-047）

| 决策 | 要点 | v3 最终状态 |
| --- | --- | --- |
| D-001 | Nuxt 3 + Nitro `cloudflare_module` 运行于 Workers | 保持 |
| D-002 | 路由与资源常量策略 | 保持（`ROUTES` / `ASSET_BASE`） |
| D-003 | 只读展示层（v1） | 被 D-025 / D-037 扩展：v3 三类内容支持本人写操作 |
| D-004 | 单一 D1 库 | 保持 |
| D-005 | 常量 / 迁移路径 | 保持 |
| D-006 ~ D-007 | 技术验证 / GitHub 部署说明 | 历史保留 |
| D-008 | 六表结构 + 原生 SQL 迁移（v1） | 扩展为 28 表（D-026 / D-037 / D-038 / D-039 / D-044） |
| D-009 | 信息架构（v1） | 由 IA v3.1 取代 |
| D-010 ~ D-011 | 暖白纸感视觉 / token（v1） | 视觉由 D-027 / DESIGN_SYSTEM v2.2 取代；3D 书本 token 保留 |
| D-012 ~ D-014 | 骨架 / 数据接入 / 组件库（v1） | 保持并扩展 |
| D-015 | BookViewer 3D 书本彩蛋 | 保持（历史豁免 `--book-page-rotate`） |
| D-016 ~ D-021 | 首页 / 生活记录 / 资料库 / 作品 / 文案 / 响应式可访问（v1） | 保持；v3 V1 品牌与导航调整 |
| D-022 | 阶段 16 部署配置就绪 | 保持 |
| D-023 ~ D-024 | 阶段 17 验收 / 阶段 20 上线 | 历史记录 |
| D-025 | v2 重构基线 | 保持（D-036 调整导航与 /friends） |
| D-026 | v2 R2 数据库扩展与认证底座 | 保持 |
| D-027 | v2 R3 设计系统换皮 + 布局壳 | 保持 |
| D-028 | v2 R4 首页落地页重做 | 保持（v3 V1 去 💖） |
| D-029 | v2 R5 查询层与 API 扩展 | 保持（v3 追加，不改既有契约） |
| D-030 | v2 R6 公共空间 | 保持 |
| D-031 | v2 R7 好友 / 私信 / 通知 | 由 D-038 调整：私信对任意同学开放 |
| D-032 | v2 R8 个人主页 / 设置 / 胶囊 / 树洞 / 勋章 / 黑名单 | 部分下线：胶囊 / 树洞由 D-043 取消（表保留）；黑名单搬设置页（D-036）；改密 / 改邮箱（D-039） |
| D-033 | v2 R9 管理后台 | 保持 |
| D-034 | v2 R10 收尾 | 保持 |
| D-035 | 部署轮：v2 覆盖上线（D1 迁移 0002–0005 + seed） | 历史记录（回滚点） |
| D-036 | v3 V1：品牌定稿 Zelm Postgraduate Room / 去 💖 / 导航 6 项 / 项目作品 / /friends 下线 / 黑名单搬设置页 / OG meta | 保持 |
| D-037 | v3 V2：三类内容归属 + 可见性（`user_id` + `is_public`，我的空间 / 公开广场 + CRUD API） | 保持 |
| D-038 | v3 V3：私信放开（任意同学，被拉黑 403）+ 全站 replace + D1 限流 | 保持 |
| D-039 | v3 V4：改密码吊销全会话 + 改邮箱 Resend 验证码 + 8 预设 SVG 头像 | 保持 |
| D-040 | v3 V5：文档总升版 + 远程迁移 0006–0008 + seed 重灌 + 覆盖部署 + 线上复验 | 历史记录 |
| D-041 | v4：首页一屏（第二屏敬请期待）+ /tools 六工具（第 7 导航）+ 三列表页只留我的空间 + 公开内容 tab（/api/public-feed）+ 资料库四科（迁移 0009）+ 书本摊开双页 + site_config 收敛 8 键 | 历史记录（已上线 v4；第二屏与单页六工具由 D-043 取代） |
| D-042 | v4 覆盖部署（Version 9e94d060）+ 站长 Zelm / 初始密码环境变量注入 / 新注册自动与站长互为好友 | 历史记录（已上线 v4） |
| D-044 | v6 统一交付：头部去「更多 / 全屏 / 浅薄荷主题」+ 首页双 CTA + 生活记录唯一一本书（去「写一篇」文案）+ 公共空间 4 tab（最新 / 最热 / 公开内容 / 我的）真页码与站长置顶（POST /api/posts/:id/pin）+ 弹窗居中 + 附件上传（迁移 0010：attachments / tool_shortcuts / posts.pinned；Supabase Storage 原生 fetch；未配置 503「存储服务尚未配置，请联系站长」；图片 >400KB 压缩）+ 站长推荐快捷网页（GET 公开，写接口仅 owner）；一次性覆盖部署 Version bc752f4f，回滚点 7a8acb3c | 现行（已上线 v6） |
| D-045 | v7：改邮箱改用图形验证码人机验证（`human_checks`，迁移 0011，表 29）、取消邮箱验证码接口 | 历史记录（v7 已上线） |
| D-046 | v8：昵称登录（注册昵称+密码+确认密码、`idx_users_nickname` 唯一索引 0012）、去六页大标题、生活记录跳转下移、删改邮箱与人机验证入口 | 历史记录（v8 已上线） |
| D-047 | v9：好友即会话（列表并集 + 虚拟项 `is_virtual` + 发消息先建会话）、书页去点写且跳转并入翻页控制条、全局隐藏滚动条、头像可点、隐私四开关（迁移 0013）与三表裁剪、八选预设头像白名单、弹窗 `max-h-[calc(100vh-4rem)]` | 已上线（Version `c17ad966-51cf-4981-9f80-c38398589332`） |
| D-043 | v5 统一交付：站长 Zelm + 默认好友 + 取消时光胶囊与情绪树洞（表保留）+ 登录注册改 AuthDialog 弹窗并删 /login /register + 首页单屏删敬请期待 + 生活记录页直接是书本并删每日打卡 + 发帖分类 学习·娱乐·生活·交流 + 聊天搜索加好友（GET /api/users/search）+ /tools 6 卡窗格 + 6 独立页 + useToolStore；一次性覆盖部署 Version 7a8acb3c，回滚点 9e94d060 | 现行（已上线 v5） |

待验证项：P-001 ~ P-005 已关闭（P-005 于 v2 R10 关闭）。

## 6. 遗留项与说明

| 项 | 状态 | 说明 |
| --- | --- | --- |
| 站长初始密码 / 演示账号 | 待用户执行 | 站长 `admin@example.com`（Zelm）初始密码由部署时环境变量 `OWNER_INITIAL_PASSWORD` 注入、上线后需在 `/settings` → 修改密码改掉；`user1/2/3@example.com` 为 seed 演示账号，按需清理 |
| 部署轮（Q1–Q3） | 未做 | 65 项改动未 commit / push；迁移 0015 仅本地应用，远程 D1 仍 29 表；未覆盖部署，线上仍 v10；线上复验待执行 |
| 邮件配置（v7 起关闭） | 已关闭（D-045） | v7 改邮箱改人机验证，不再发送邮件；`POST /api/me/email-code` 已删除（线上 405），`RESEND_API_KEY` 可保留或删除；`email_verify_codes` 表与 `server/utils/resend.ts` 保留不用 |
| 附件存储（Supabase） | 已执行（v7 前补齐，2026-12-25） | 线上已配 `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET=zelm-attachments`（公开读 bucket），实测 `POST /api/attachments` 200 → 公共 URL 200 → `DELETE /api/attachments/:id` 200 |
| 公告管理后台 | 已做（阶段 6） | `/admin/announcements` 支持发布、编辑、启停与删除；启用公告展示在首页与公共空间顶部 |
| 举报 / 数据看板 / 勋章发放 | 本地完成（F4，未部署） | reports 表 + 举报审核页、只读 /admin/dashboard、发帖与获赞自动发放 post_count/like_received 勋章；checkin_streak 保持 manual |
| 注册邮箱验证 | 已取消（D-046 / D-047） | v8 改昵称登录、删改邮箱与人机验证入口（`human_checks` 表与 `resend.ts` 保留但无调用方）；v9 隐私四开关、八选预设头像、好友即会话已上线 |
| 私信实时性 | 轮询 5 秒 | 无 WebSocket / Durable Objects（架构约束） |
| 通知分页 / 好友列表页 | 通知分页已做（F2）/ 好友列表页未做 | `/notifications` 支持 limit/offset 分页；`/friends` 页面已下线（接口保留）；v5 起聊天页提供昵称搜索加好友（`GET /api/users/search`，30/min/uid） |
| 限流实现 | D1 计数 | `rate_limits` 表按窗口 UPSERT，无内存 / KV 加速；窗口过期后自动重置 |
| `public/images`、`public/files` | 部分占位 | 预设头像 8 个 SVG 已提供；其余封面 / 文件仍占位，外链可用 |
| 工程标识 / LEGACY_TITLES | 保留 | `zelm-postgraduate-study-room` 与 `LEGACY_TITLES` 为历史兼容，不属页面文案 |
| 占位页面 | 无 | v5 已删首页第二屏「敬请期待」与 `HomeComingSoon.vue`，首页为单屏 Hero |

## 7. 复现步骤

```bash
# 1) 安装（postinstall 自动 nuxt prepare）
npm install

# 2) 本地 D1 迁移 + 重灌 seed（幂等；清空 29 表后插固定 id；v6 seed 保留 4 张历史表结构但无样例）
npm run db:migrate:local
npm run db:seed:local

# 3) 开发服务器
npx nuxt dev --port 3020 --host 127.0.0.1

# 4) 生产构建 + 配置校验（不部署）
npm run build
npx wrangler deploy --dry-run
```

- 验收脚本为一次性验证工具（Edge 无头 CDP + Node fetch 脚本），已清理不入库。
- 手动复验（v6 口径）：游客访问 `/` 首屏 Hero 双 CTA（未登录点主按钮弹 `AuthDialog`，登录后主按钮进 `/study-room/life`）→ 头部右侧仅头像菜单 / 移动菜单，页面无「更多 / 全屏 / 浅薄荷主题」→ `/tools` 顶部「站长推荐」区（空态「站长还没有添加推荐网页。」，站长登录可增删改）→ `/community` 四 tab（最新 / 最热 / 公开内容 / 我的）+ 页码分页（无「加载更多」），站长在详情页可置顶 → `/study-room/life` 唯一书本、点书页写当天日记（无「写一篇」字样）→ `/settings` 传头像（未配存储 503 提示）。
- 手动复验（v5 口径，历史）：游客访问 `/` 应为单屏 Hero（无公告卡 / 在线人数 / 最近生活记录 / 敬请期待）与 7 项导航（含「工具」）→ 点「项目作品」确认 history 不增长 → 访问 `/friends`、`/time-capsules`、`/tree-holes`、`/login`、`/register` 均得 404 → 点「登录」弹 `AuthDialog`（登录 / 注册切换，Esc 关闭，URL 不变）→ 登录 `admin@example.com`（Zelm，初始密码由部署时 `OWNER_INITIAL_PASSWORD` 注入）或 `user1@example.com` / `TestPass123!` → `/settings` 试 8 个预设头像、修改密码（改完弹登录弹窗并提示「密码已修改，请重新登录」）、更换邮箱（本地需 mock Resend）→ `/study-room/life` 直接显示摊开书本、点书页或「写一篇」写日记、无每日打卡 → `/tools` 六卡窗格进 6 个独立页 → `/chat` 搜索昵称加好友 → `/community/new` 分区 学习 / 娱乐 / 生活 / 交流。

## 8. 签署

| 项 | 结论 |
| --- | --- |
| 本地全站验收（v2 R10） | 通过（见附录 A） |
| 本地 v3 V1–V4 验收 | 通过（API 矩阵 + 限流 + 浏览器 E2E + §5.3 grep） |
| 本地 v4 验收 | 通过（API 31 PASS / 浏览器 E2E 全过 / 五档零滚动 / build + dry-run exit 0 / §5.3 0 命中） |
| 本地 v9 验收 | 通过（`nuxt prepare` / build 1.15 MB / 371 kB gzip / dry-run exit 0；`db:migrate:local` 5 commands 含 0013，d1_migrations 12；`wrangler dev` `verify.mjs` 21 PASS / 0 FAIL） |
| 远程部署与线上复验（v9） | **已执行（2026-12-25）**：D1 备份 `zelm-d1-backup-v9`（38714B / 464 行 / 130 INSERT）+ apply 0013（5 commands）+ seed 重灌 + deploy（Version ID `c17ad966-51cf-4981-9f80-c38398589332`，回滚点 v8 `3e7a7fab-c725-407c-94fc-2592b3e47842`）+ 线上 27 项复验（26 PASS，唯一 FAIL 为脚本密码写错）+ 测试数据清理 |
| 远程部署与线上复验（v6） | **已执行（2026-12-25）**：远程 D1 备份（zelm-d1-backup-v6，30321B / 399 行 / 95 INSERT）+ 迁移 0010（8 commands）+ v6 seed 重灌（u=4 d=0 r=0 w=0 p=3 pinned=0 att=0 sc=0 fr=5 s=0）+ deploy（Version ID `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`，回滚点 `7a8acb3c-2273-4676-abaa-d356428c42f6`）；线上复验 200/404/断言/权限/503 全过；注册临时账号 id=13 自动与 Zelm 好友后重灌复位（详见 DECISIONS D-044） |
| 本地 v5 验收 | 通过（E2E 50 PASS / 0 FAIL；Edge CDP UI 全过；五档零滚动单 deck；build + dry-run exit 0；§5.3 清理；grep 胶囊/树洞/打卡/旧登录路由 0） |
| 远程部署与线上复验（v5） | **已执行（2026-12-24）**：远程 D1 备份（zelm-d1-backup-v5）+ 0009 已应用无需新迁移 + v5 seed 重灌 + deploy（Version ID `7a8acb3c-2273-4676-abaa-d356428c42f6`，回滚点 `9e94d060-b69b-4888-8f80-83a4d583b09f`）；live 30 PASS 1 FAIL（口径）；线上注册临时用户自动与 Zelm 好友；测试后已清（users 4、sessions 0、rate_limits 0）（详见 DECISIONS D-043） |
| 远程部署与线上复验（v4） | **已执行（2026-12-24）**：远程备份 + 迁移 0009 + v4 seed 重灌 + deploy（Version ID `9e94d060-b69b-4888-8f80-83a4d583b09f`，回滚点 `87a18f81…`）；站长 Zelm 新密码 200 / 旧密码 401 / 好友 [4,3,2] / 新注册自动好友 [1] 均通过（详见 DECISIONS D-042） |
| 构建 / 部署配置校验 | 通过（`NODE_ENV=production npm run build` exit 0、`wrangler deploy --dry-run` exit 0） |
| 远程部署与线上复验（v3 V5） | **已执行（2026-12-23）**：D1 迁移 0006–0008 + v3 seed；deploy 成功（Version ID `87a18f81-d98d-458f-95d7-489b0c0f2ac0`）；线上路由 / API E2E / 浏览器 E2E / 控制台 0 通过（详见 DECISIONS D-040） |
| 文档 v3 最终版 | 齐全（PROJECT_BRIEF v3.0 / IA v3.1 / DATABASE v3.3 / DESIGN_SYSTEM v2.2 / DECISIONS v1.34 / PROGRESS v3.5 / HANDOFF v3.0 / ACCEPTANCE v3.0 / SECRETS v1.2 / README v3） |
| 文档 v4 最终版 | 齐全（PROJECT_BRIEF v3.2 / IA v3.3 / DATABASE v3.5 / DESIGN_SYSTEM v2.3 / DECISIONS v1.36 / PROGRESS v3.7 / HANDOFF v3.2 / ACCEPTANCE v3.2 / SECRETS v1.3 / README v3.2） |
| 文档 v5 最终版 | 齐全（PROJECT_BRIEF v3.3 / IA v3.4 / DATABASE v3.6 / DESIGN_SYSTEM v2.4 / DECISIONS v1.37 / PROGRESS v3.8 / HANDOFF v3.3 / ACCEPTANCE v3.3 / SECRETS v1.4 / README v3.3） |
| 文档 v9 最终版 | 齐全（PROJECT_BRIEF v3.7 / IA v3.8 / DATABASE v3.10 / DESIGN_SYSTEM v2.7 / DECISIONS v1.41 / PROGRESS v4.2 / HANDOFF v3.7 / ACCEPTANCE v3.7 / SECRETS v1.8 / README v3.7） |
| 文档 v6 最终版 | 齐全（PROJECT_BRIEF v3.4 / IA v3.5 / DATABASE v3.7 / DESIGN_SYSTEM v2.5 / DECISIONS v1.38 / PROGRESS v3.9 / HANDOFF v3.4 / ACCEPTANCE v3.4 / SECRETS v1.5 / README v3.4） |

---

## 附录 A：v2 R10 全站终验记录（历史，保留）

- **路由覆盖**：公开 12 条（`/`、`/study-room/life`、`/study-room/life/2026-12-10-major-outline`、`/study-room/resources`、`/study-room/works`、`/study-room/works/1`、`/community`、`/community/1`、`/u/2`、`/tree-holes`、`/login`、`/register`）；登录 10 条（含当时的 `/friends`，v3 V1 已下线）；管理后台 4 条；未登录受限 9 条 302；404 `/community/9999`、`/u/99999`。
- **响应式**：五档视口（375 / 768 / 1024 / 1280 / 1440）`scrollWidth <= innerWidth` 全通过，h1 唯一。
- **WCAG 2.1 AA**：skip-link、焦点可见、tablist roving tabindex、Esc 关闭菜单归还焦点、ARIA（`lang` / 地标 / `role=status|alert` / `aria-current|selected|invalid`）、reduced-motion 降级；对比度见 §3.3。
- **三态机**：C-1 / TH-1 / TC-1 / N-1 空态与 E-1 错误态（CDP Fetch 拦截 `/api/posts` 验证）通过。
- **公告卡**：`GET /api/announcements` 匿名 200 两条；首页与公共空间顶部显示；关闭后同会话 SPA 跳转保持关闭（`watch(items)` + `syncDismissed`）；新会话重现；无公告不渲染。
- **管理后台权限差**：owner 全操作；admin 只读用户与站点配置、可删内容；平台用户访问 `/admin` 得 403 错误页。
- **控制台**：console error 0、未捕获异常 0、hydration mismatch 0；匿名首屏无 `/api/auth/me` 401 噪声。
- **安全**：公开名片仅白名单字段；游客写接口 401；非会话成员读私信 403；非本人回应树洞 403；他人私有 / 未开启胶囊 404。
- **seed 定稿（当时）**：`site.title` = 研友自习室、`nav.items` 7 项、`announcements` 2 条（v3 V1 已更新为新值）。