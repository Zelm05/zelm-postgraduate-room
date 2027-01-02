# Zelm Postgraduate Room · 进展

> 文档版本：v4.10（阶段线自 v2 R1 起改用 R1–R11；R1–R10 全部收口，R11 并入 R10；v3 V1–V5、v4、v5、v6、v7、v8、v9、v10 全部收口并已上线；U0–U4 深色星空换肤 + 昼夜循环背景本地完成，未部署；v2.11 暖灯书房换色本地完成，未部署；T1–T5 苔绿窗台主题整改本地完成，未部署；T6 视觉修正本地完成，未部署；P0–P3 打磨与 F1–F4 功能增强本地完成，未部署）
> 最后更新：F4 六项功能增强（2027-01-02，本地完成，部署轮另开）——迁移 0015 新增 user_tools/reports、工具云同步、举报审核、勋章自动发放、管理看板、我的收藏与可访问性核对；Version ID 仍为 v10 `6676ea0c-f0df-449b-a5c0-6c90206a4354`
> **当前状态：v10 已上线** —— https://luminae.dpdns.org（Worker `zelm-postgraduate-study-room`，Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）
>
> **U 轮状态：U0–U4 本地完成，未部署**（深色星空换肤 + 全站主题换肤 + 昼夜循环背景 + 本地全站验收）—— 42 个已有文件修改 + 3 个新文件（`utils/day-cycle.ts`、`components/DayCycleBackground.vue`、`tests/day-cycle.test.ts`），共 45 项改动，全部未提交、未部署；线上仍是 v10。
> **v2.11 状态：暖灯书房换色本地完成，未部署**（tokens.css + utils/day-cycle.ts + tests/day-cycle.test.ts + DESIGN_SYSTEM v2.11 + DECISIONS D-050）；未 commit、未 push、未 deploy。
> **T1–T5 状态：苔绿窗台主题整改本地完成，部署轮另开**；未 commit、未 push、未 deploy。
> **T6 状态：工具页图标细化 + 背景柔光束 + 真叶形 本地完成**；未 commit、未 push、未 deploy。
> **P0–P3 状态：交互与可访问性打磨 本地完成**；未 commit、未 push、未 deploy；停在部署轮 Q1–Q3 决策前。
> **F1–F3 状态：零迁移功能增强 本地完成**；未 commit、未 push、未 deploy。
> **F4 状态：六项功能增强 本地完成**；迁移 0015 仅本地应用，未 commit、未 push、未 deploy；停在部署轮决策前。

## F4 六项功能增强（done · 本地 · 未部署）

- **迁移与表**：migrations/0015_v11_f4.sql 新增 `user_tools`、`reports` 两表（31 表，仅本地 D1 已应用）；0000–0014 不动。
- **代码**：queries/f4.ts + queries/posts.ts 发帖/获赞触发勋章；7 个新 API（me/tools GET/PUT、me/favorites GET、reports POST、admin/reports GET、admin/reports/:id/status POST、admin/dashboard GET）；写路由 49、限流规则 +2；BaseIcon 增 flag/chart/cloud；/tools 云同步按钮；/community/[id] 与 PostCommentItem 举报入口；新页 /me/favorites、/admin/reports、/admin/dashboard；routes 与入口同步。
- **文档**：DESIGN_SYSTEM v2.16、DECISIONS v1.49（D-055）、PROGRESS v4.10、ACCEPTANCE v4.6、HANDOFF v4.6、README 与 DATABASE v3.13 / IA v4.1 索引。
- **验证**：typecheck 0；npm test 16 文件 133 全绿；production build Σ 1.36 MB (427 kB gzip)；smoke:http 29/29 PASS；§5.3 14 项全白名单；1440px 浏览器实测控制台 error 0。

## F1–F3 零迁移功能增强（done · 本地 · 未部署）

- **F1 内容搜索**：utils/search.ts、queries/posts.ts q 参数、server/api/posts/index.get.ts 与 public-feed.get.ts、pages/community/index.vue 防抖 ?q=、资料库/作品/生活记录三页客户端搜索（生活记录命中数 + 上一处/下一处 + BookViewer focusIndex 高亮）。
- **F2 通知分页**：queries/notifications.ts offset/total/hasMore、server/api/notifications/index.get.ts 默认 20、pages/notifications/index.vue 底部翻页并保留全量未读数。
- **F3 工具与聊天**：composables/useToolStore.ts TOOL_KEYS/exportTools/importTools/归一化函数、pages/tools/index.vue 导出导入与空态提示、tools/todo.vue、tools/week-plan.vue、tools/pomodoro.vue、pages/chat/index.vue 草稿/重试/未读标题/日期分组。
- **文档**：DESIGN_SYSTEM v2.15（§5.3 行号校正）、DECISIONS v1.48（D-054）、PROGRESS v4.9、ACCEPTANCE v4.5、HANDOFF v4.5、README 与 DATABASE/IA 索引。
- **验证**：typecheck 0；npm test 15 文件 128 全绿；production build Σ 1.31 MB (414 kB gzip)；smoke:http 26/26 PASS；F4 待确认。


## P0–P3 交互与可访问性打磨（done · 本地 · 未部署）

| 项 | 内容 |
| --- | --- |
| 代码（13） | `assets/css/tokens.css`（ease-out/spring、color-scheme、accent-color、--text-display clamp、scroll-padding-top、::selection、page 过渡）、`tailwind.config.ts`（extend.transitionTimingFunction）、`nuxt.config.ts`（pageTransition）、`components/BaseButton.vue`、`components/BaseCard.vue`、`components/BaseHeading.vue`、`components/BaseProse.vue`、`components/HomeHero.vue`、`pages/tools/index.vue`、`components/DayCycleBackground.vue`、`components/BookViewer.vue`、`utils/day-cycle.ts`（border-strong mix 0.65）、`tests/day-cycle.test.ts`（新增 1440 分钟 border-strong ≥3 断言） |
| 文档（8） | DESIGN_SYSTEM v2.14、DECISIONS v1.47（D-053）、PROGRESS v4.8、ACCEPTANCE v4.4、HANDOFF v4.4、README、DATABASE.md:430、IA.md:343 |
| 验证 | typecheck 0；npm test 14 文件 122 全绿；生产构建 Σ 1.27 MB (404 kB gzip)；smoke:http 26/26 PASS；1440 分钟逐点对比度 ink 13.183 / soft 7.395 / faint 5.929 / acc 5.544 / on 5.993 / ink-card 13.326 / acc-card 6.07 / border-strong 3.112；§5.3 白名单复核中 |
| 状态 | 本地完成，未 commit / push / deploy；线上仍 v10；等部署轮 Q1–Q3 |

## T6 视觉修正（done · 本地 · 未部署）

| 项 | 内容 |
| --- | --- |
| 问题 | 工具页六图标不随主题变化、背景斜线 hard stripe 奇怪、叶子是方形 |
| 代码 | `components/BaseIcon.vue`（新增 timer/breath/countdown 3 图标）、`pages/tools/index.vue`（六卡图标映射 + 图标壳 rounded-pill）、`utils/day-cycle.ts`（`buildSunRays` conic 柔光束 + `--color-accent-soft` 派生）、`components/DayCycleBackground.vue`（rays 软遮罩/blur + leaf 100% 叶形）、6 文件 `rounded-full`→`rounded-pill`（AvatarPicker、ContentStatusBadge、ConversationItem、PostCard、PostCommentItem、chat/index） |
| 文档 | DESIGN_SYSTEM v2.13、DECISIONS v1.46（D-052）、PROGRESS v4.7、ACCEPTANCE v4.3、HANDOFF v4.3、README |
| 验证 | typecheck 0；npm test 14 文件 121 全绿；build exit 0；smoke 26/26 PASS；浏览器 1440px 图标圆角 9999px、rays conic-gradient+mask 生效、leaf 100% 叶形 |
| 状态 | 本地完成，未 commit / push / deploy；线上仍 v10 |

## T1–T5 苔绿窗台主题整改（done · 本地 · 部署轮另开）

| 项 | 内容 |
| --- | --- |
| 视觉基准 | `D:\Prompt\theme-previews\03-moss-sill.html` :root 与 PHASES.day；浅苔绿日光为主、夜间深墨绿静谧，纯 CSS 无位图 |
| 代码文件（7） | `assets/css/tokens.css`（T1 21 色与派生 + T4 苔绿箭头光标）、`components/AppHeader.vue`（T2 胶囊三列居中）、`components/DayCycleBackground.vue`（T3 12 层昼夜装饰）、`utils/day-cycle.ts`（T3 PHASES 四时段 + T5.0 夜间危险色覆写）、`tests/day-cycle.test.ts`（T3/T5.0 8→9 用例）、`components/BookPage.vue`、`components/BookViewer.vue`（T4 scoped cursor 改变量） |
| 文档（8） | `docs/DESIGN_SYSTEM.md` v2.12、`docs/DECISIONS.md` v1.45（D-051）、`docs/PROGRESS.md` v4.6、`docs/ACCEPTANCE.md` v4.2、`docs/HANDOFF.md` v4.2、`README.md`、`docs/DATABASE.md:430`、`docs/IA.md:343` |
| 验证 | typecheck 0；npm test 14 文件 119 全绿；生产构建 Σ 1.26 MB (402 kB gzip)；smoke:http 26/26 PASS；§5.3 grep 14 项全白名单；cursor 声明 9 处、cursor:none 0；1440 分钟文本对比度最低 ink/bg1 13.18、soft 7.40、faint 5.93、acc 5.54、含 orb 4.84；夜间 danger/card 6.64 |
| 状态 | 本地完成，未 commit / push / deploy；线上仍 v10（Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`），正式部署另开一轮 |

## U0–U4 记录（done · 本地验收 2026-12-30 · 未部署）

| 阶段 | 名称 | 状态 | 说明 |
| --- | --- | --- | --- |
| U0 | 深色星空视觉规格确认 | done | 纯文档：确认 `assets/css/tokens.css` 为原始值唯一定义点（RGB 三元组 + tailwind `rgb(var()/<alpha-value>)` 映射）；识别两处深色化硬风险并给出新 token——`text-surface` 19 处用于 accent/danger 底（浅紫底白字 2.72:1 不达标，改 `--color-on-accent` 深字）、`bg-ink/50` 3 处遮罩（深色下会变亮雾，改 `--color-overlay`）；确定 accent 167 139 250、首页 CTA 渐变白字、全站 primary 实心浅紫深字、仅 CSS 无位图、不新增依赖 |
| U1 | token 换肤（tokens.css / tailwind.config.ts / DESIGN_SYSTEM v2.9） | done | 第 1–9 节换深色值并新增 token / 工具类映射；19 处 `text-surface`→`text-on-accent`、3 处 `bg-ink/50|40`→`bg-overlay/65`；`HomeWordmark` 用 font-serif-latin + tracking-[-0.02em]；`BaseButton` 增 variant cta；`HomeHero` 主 CTA 用 `bg-cta` + `text-on-cta`；DESIGN_SYSTEM §2/§3 对比度表实测 |
| U2 | 全站换肤（表单 / 壳层 / 空态等语义类） | done | 所有 input/textarea/select 与工具页输入框（19 文件 40 处）改 `bg-input-bg`；工具页 5 处输入框边框 `border-border`→`border-border-strong`；壳层描边 `border-border-glass/20`（AppFooter、CookieNotice、AuthDialog、ContentEditorDialog、AppUserMenu）；`EmptyState` 线稿 `text-accent/50`、标题 font-serif-latin；`AnnouncementBar` 置顶底 `bg-accent-soft` + `border-accent/60` |
| U3 | 昼夜循环背景（utils/day-cycle.ts + DayCycleBackground.vue） | done | 9 锚点 24h 线性插值、时区固定 Asia/Shanghai、逐分钟明度上限 `[32,48,92]`；`fixed z-0` 基色层 1.8s transition + 三层漂移（仅 transform/opacity，60–90s）；`layouts/default.vue` 挂在 `relative z-10` 内容层之前；`body::before/::after` z-index 1 并读 `--pattern-sparkle-opacity`；`prefers-reduced-motion` 全关；`tests/day-cycle.test.ts` 8 测试；DESIGN_SYSTEM v2.10 §2.12/§3.5 |
| U4 | 全站验收与文档回写 | done | 自动验证 4 条命令全过；静态 grep / 语义类映射 / focus-visible / reduced-motion 全过；预览 SSR 22 静态 + 6 动态路由 200/404 单 h1 无 hydration；对比度复验 + 表单/弹层新增项；回写 PROGRESS v4.4 / DECISIONS v1.43（D-049）/ ACCEPTANCE v4.0 / HANDOFF v4.0 / README 版本引用 |

- **改动面**：42 M + 3 新 = 45 项（`git diff --stat`：286 insertions / 201 deletions）；新文件 `utils/day-cycle.ts`（9 锚点插值、`phaseAt`、`sampleDayCycle`、`compositeBackground`、`contrastRatio`、`buildDayCycleStyles`、`buildDayCycleBodyStyle`）、`components/DayCycleBackground.vue`、`tests/day-cycle.test.ts`（8 用例）。
- **自动验证**：`npm run typecheck` exit 0（余两条既有 WARN：`compileRouteTemplate` / `RateLimitRule` 重复导入）；`npm test` 14 文件 118 测试全绿（1.53s）；`NODE_ENV=production npm run build` exit 0（Σ 1.25 MB / 400 kB gzip）；`npm run smoke:http` 26/26 PASS；无 workerd / wrangler / 87xx 残留。
- **对比度关键值**：U1 表 ink/paper 17.89、ink-soft 10.18、ink-faint 7.36、accent 7.40、on-accent/accent 7.21、on-accent/danger 7.09、danger/paper 7.28；表单 `bg-input-bg [11,12,21]` 上 ink 17.32 / ink-soft 9.86 / ink-faint 7.13 / accent 7.16。昼夜背景逐分钟 1440 点峰值合成色 `[29, 33, 63]` ≤ 上限 `[32, 48, 92]`，最低在 12:13（第 733 分钟）合成 `[21, 33, 63]`：ink 14.13 / ink-soft 8.04 / ink-faint 5.81 / accent 5.84；24 整点最低 12:00 合成 `[20, 33, 63]`：ink 14.15 / soft 8.05 / faint 5.82 / accent 5.85（全部 ≥ 4.5:1）。
- **文档同步**：DESIGN_SYSTEM v2.10（§2.12 时段锚点/明度上限/层叠、§3.5 24 整点实测）、DECISIONS v1.43（D-049）、ACCEPTANCE v4.0（§0 U 轮验收结论）、HANDOFF v4.0（§7.0f U 轮本地状态）、PROGRESS v4.4（本表）、README 索引。
- **状态**：全部本地完成，未 commit、未 push、未 deploy；线上仍为 v10（Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`）；下一步为独立部署轮。

## v2.11 暖灯书房换色（done · 本地 · 未部署）

| 项 | 内容 |
| --- | --- |
| 主题 | 暖灯书房（夜自习室）：深胡桃木底 paper 14 12 10 / surface 26 23 20 / ink 245 238 224 / accent 224 170 90 / on-accent 与 on-cta 24 18 10 |
| 改动文件 | assets/css/tokens.css（17 个色值 + 派生 shadow-glow / mesh / blob / dot / sparkle / 两条渐变）；utils/day-cycle.ts（9 锚点暖化，phase 与时段边界不变，明度上限 RGB 62 52 36）；tests/day-cycle.test.ts（INK/INK_SOFT/INK_FAINT/ACCENT、MAX_R [62,52,36]、noon 断言改为红通道 > 蓝通道）；docs/DESIGN_SYSTEM.md v2.11；docs/DECISIONS.md v1.44（D-050） |
| 对比度 | ink/paper 16.91、ink-soft/paper 11.09、ink-faint/paper 7.13、accent/paper 9.36、on-accent/accent 8.91、on-accent/danger 6.42、border-strong/paper 3.67、accent/surface-muted 7.65 |
| 昼夜背景 | 逐分钟 1440 点峰值 [55, 40, 27] ≤ 上限 [62, 52, 36]；最低对比度 15:22：ink 12.28 / ink-soft 8.06 / ink-faint 5.18 / accent 6.80 |
| 验证 | npm run typecheck exit 0；npm test 14 文件 118 测试全绿；NODE_ENV=production npm run build exit 0（Σ 1.25 MB / 400 kB gzip）；npm run smoke:http 26/26 PASS |
| 状态 | 未 commit、未 push、未部署；线上仍 v10 |

## v2 阶段状态（R1–R11）

| 阶段 | 名称 | 状态 | 说明 |
| --- | --- | --- | --- |
| R1 | 重构基线与设计定稿 | done | 纯文档：PROJECT_BRIEF / IA / DATABASE / DESIGN_SYSTEM 升 v2.0，DECISIONS D-025，PROGRESS 改写 |
| R2 | 数据库扩展与认证底座 | done | 迁移 0002–0005 落 24 表 + seed 扩展；PBKDF2 注册/登录/会话/退出/me + requireUser/requireAdmin + auth 中间件 + 只读白名单；登录注册基础页 |
| R3 | 设计系统换皮与布局壳 | done | tokens.css / tailwind.config.ts 浅薄荷化；胶囊导航 + AppUserMenu + AppMobileNav；删除旧版预留槽位入口与提示组件；原内容站换皮不改数据流 |
| R4 | 首页 Hero 与落地页重做 | done | ExamCrafts 落地 Hero（倒计时胶囊 + 字标💖 + 定位副标题 + 随机 slogan + 双 CTA + 6 功能图标行 + 在线人数胶囊）+ 两屏 deck（Hero / 敬请期待：桌面箭头+圆点、键盘 ←/→、移动触摸滑动、reduce 关过渡）+ 最近的生活记录（数据流与三态不变） |
| R5 | 查询层与 API 扩展 | done | queries 六业务查询 + server/utils/api.ts + 28 个业务 API；api-readonly 按路径+方法模板白名单；middleware auth/guest + routes 认证标注；useAuth 封装（登录注册页 R2/R3 已完成，本轮只补中间件与封装） |
| R6 | 公共空间（帖子广场 / 详情 / 发帖） | done | /community（五 tab + 加载更多 + C-1 引导）、/community/:id（正文/点赞收藏/评论增删/404 D-3）、/community/new（auth 中间件 + 校验 + 防重复）；PostCard / PostTabBar / PostCommentItem / PostComposer / SkeletonPost*；未改查询/API/认证/DB |
| R7 | 好友、私信、通知 | done | /friends（三 tab：好友/申请/推荐 + 接受拒绝移除加好友就地更新）、/chat（会话列表+聊天窗+?after 增量 5 秒轮询与清理+?with 直达）、/notifications（类型筛选+单条/全部已读）；FriendItem/FriendRequestItem/ConversationItem/MessageBubble/NotificationItem/ChatComposer；F-1/F-2/M-1/M-2/N-1 |
| R8 | 个人主页、设置、时光胶囊、情绪树洞、勋章墙 | done | /me、/u/:userId、/settings、/time-capsules、/tree-holes、/me/badges + 好友页黑名单 tab；ProfileHeader / StatsGrid / CapsuleCard / TreeHoleCard / BadgeCard / BlacklistItem；queries/profiles.ts + 6 个 API + 名片拉黑 |
| R10 | 收尾：公告卡 / seed 定稿 / P-005 关闭 / 全站终验 / 文档 v2 最终版 | done | 公告卡（queries/announcements + GET /api/announcements + AnnouncementBar 首页/公共空间）；seed site.title 研友自习室 + 7 项导航 + 2 条公告；P-005 closed；全站终验（五档横溢 0、h1 唯一、WCAG 对比度、键盘、三态、console/hydration 0）；build + deploy --dry-run exit 0；ACCEPTANCE / HANDOFF / PROJECT_BRIEF / IA / README 升 v2 最终版 |
| R11 | 全站验收、交付文档刷新与上线准备 | done（并入 R10） | R10 已完成文档与构建收尾；部署已在部署轮完成（见下「部署轮」记录） |
| 部署轮 | v2 收口版覆盖上线 | done | 远程 D1 补迁移 0002–0005 + 灌 v2 终态 seed；build exit 0 + deploy --dry-run exit 0 + deploy 成功（Version ID `6fa07333-049d-4e7f-b01f-94e449c962e1`）；luminae.dpdns.org 路由 / 端到端 / 管理员只读 / console 0 复验通过；文档回写 DECISIONS v1.29 D-035 |

## v3 阶段状态（V1–V5）

| 阶段 | 名称 | 状态 | 说明 |
| --- | --- | --- | --- |
| V1 | 品牌 / 去💖 / 导航 7→6 / 项目作品改名 / 好友下线 / 黑名单搬设置页 / OG meta | done | 纯配置与文案收口；不碰 DB / API 契约 / 依赖 / 部署；详见下方「v3 V1 记录」 |
| V2 | 三类内容独立空间（三表归属 / 迁移 0006 / 三套 CRUD） | done | 迁移 0006 + viewerId 可见性 + 9 个写接口 + 列表/详情/首页/名片页装配 + 草稿自动保存；详见下方「v3 V2 记录」 |
| V3 | 私信放开 + 全局 replace + 写接口限流 | done | 迁移 0007 rate_limits + 私信放开黑名单拦截 + 全站 replace + 限流中间件；详见下方「v3 V3 记录」 |
| V4 | 账号安全：改密码 + 吊销会话 / 改邮箱（Resend 验证码）/ 预设头像 | done | 迁移 0008 email_verify_codes + password/email-code/email 三 API + Resend 工具 + 8 SVG 预设头像 + 限流与白名单；详见下方「v3 V4 记录」 |
| V5 | 文档总升版 + 远程迁移 0006–0008 + seed 重灌 + 覆盖部署 + 线上复验 | done | Version ID `87a18f81-d98d-458f-95d7-489b0c0f2ac0`；详见下方「v3 V5 记录」 |

## v9 阶段状态

| 阶段 | 名称 | 状态 | 说明 |
| --- | --- | --- | --- |
| v10 | 作品附件保存失败修复 / D1 真读写复验 / 去「我的空间 · 」前缀 / 跳转示例日 2027-01-01 / 书页点击创建 / 心情改天气（0014）/ 删引导小字 / 设置页头部 / 回退优化（D-048） | done | 已上线：Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`，回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`；迁移 0014 重建 diaries（mood→weather，29 表不变） |
| v9 | 好友即会话 / 头像可点 + 隐私四开关 / 八选预设头像 / 全局隐藏滚动条 / 弹窗高度 / 书页去点写（D-047） | done | 已上线：Version ID `c17ad966-51cf-4981-9f80-c38398589332`，回滚点 v8 `3e7a7fab-c725-407c-94fc-2592b3e47842`；迁移 0013 四列（29 表不变） |

## v10 记录（done · 2026-12-25）

- **背景**：用户 v10 任务书（D-048）—— 修作品附件保存失败；确认 tool_shortcuts 与 conversations/messages 为 D1 真读写；去「我的空间 · 」前缀；BookViewer 跳转示例日 2027-01-01；生活记录书页点击创建；心情改天气（0014）；删引导小字；设置页 sr-only 头部；回退优化与 CDP 实测；文档、本地/线上验证与一次性部署。
- **根因与修复**：`ContentEditorDialog.vue:195` 把 `UploadedAttachment[]`（字段 `original_name`）传给 `appendAttachmentMarkers`，`utils/attachments.ts` 的 `sanitizeName(a.name)` 对 undefined 调 `.replace` 抛 TypeError → 显示「保存失败，请稍后重试」。修 `sanitizeName(name: unknown)`，marker 读 `a.name ?? a.original_name`（日记、公共空间新帖同修）；`AttachmentDropzone.vue` catch 改透出 `e.data.message || e.data.statusMessage || error.value || e.message`。
- **D1 真读写**：`tool_shortcuts` 与 `conversations/messages` 均读写 D1；线上 owner 增改删推荐链接 200、聊天发消息刷新仍在、切会话仍见。
- **界面**：resources 标题「全部资料」/「资料 · 科目」，works「全部项目作品」；`BookViewer.vue` 跳转 placeholder 示例改 `2027-01-01`，空态「还没有日记」；删生活记录页两按钮，恢复空书页点击 → `emit('create')`，`section.book-root` 可聚焦支持 Enter/Space，未登录登录成功后自动打开创建弹窗；删 resources/works/chat/states.ts M-1/M-2 引导副文案，`EmptyState.vue` description 为空不渲染 p；settings 改 `<h1 class="sr-only">设置</h1>`。
- **心情改天气**：新增 `migrations/0014_v10_weather.sql` 重建 diaries（weather TEXT NOT NULL DEFAULT 'sunny' CHECK IN ('sunny','cloudy','overcast','rain','windy')，旧值 happy→sunny/calm→cloudy/tired→overcast/low→rain/excited→sunny，重建 4 索引；不改 0000–0013）；`site_config` moods 行远程 UPDATE 为 weather（晴 ☀️/多云 ⛅/阴 ☁️/小雨 🌧️/大风 💨）；全链路 WeatherCode/WeatherOption/DEFAULT_WEATHER/parseWeather/DiaryMeta/ContentEditorDialog/BookPage/queries/diaries/publicFeed/API 改名。
- **回退规范**：`constants/routes.ts` 新增 `isPrimaryNavPath(path)`；`AppSmartLink` 改 `:replace="useReplace"`；AuthDialog 同主导航集用 replace；清理 AppUserMenu 登出、community/new、u/[userId]、life/[slug]、works/[slug]、notifications 的强制 replace 及 DiaryCard/BookPage NuxtLink replace prop；query 级 router.replace 保留。
- **本地验证**：nuxt prepare + build exit 0（1.15 MB / 370 kB gzip）；dry-run 通过；wrangler dev 全路由 200/404/302、三态、WCAG、键盘、CRUD、上传与非法拒绝、history 回退实测；grep 无引导小字/我的空间 · /心情。
- **远程部署**：备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v10/zelm-study-room-before-v10.sql`（42477 B / 149 INSERT）→ apply 0014（9 commands）→ 更新 site_config weather 行（未重灌 seed，保留真实数据）→ deploy → **Version ID `6676ea0c-f0df-449b-a5c0-6c90206a4354`**；回滚点 v9 `c17ad966-51cf-4981-9f80-c38398589332`。
- **线上复验**：八路由快照断言无引导小字/「我的空间 ·」/心情；作品附件 png/jpg/pdf 上传 200 + 公共 URL 200 + D1 attachments 行 + 详情恢复；非法魔数 400、超 5MB 413；浏览器作品创建成功并带附件；owner 推荐链接增改删 200；聊天消息刷新后仍在；history.length 实测符合 D-048（7 主界面互跳不增长、详情 +1、回主界面 +1、后退正确）。
- **清理**：线上测试 works/attachments/messages/临时 owner session 已清，最终 u=4 w=0 att=2 m=4 c=5 sc=0 d=0；`v10tmp` 与 `v10tok.tmp` 待清理，保留备份目录。
- **文档**：DECISIONS v1.42（D-048）、本文件 v4.3、DATABASE v3.11、并同步 IA/DESIGN_SYSTEM/HANDOFF/ACCEPTANCE/SECRETS/PROJECT_BRIEF/README/wrangler.toml 头注释。

## v9 记录（done · 2026-12-25）

- **背景**：用户 m12539 v9 九项任务书（D-047）——好友即会话、生活记录书跳转对齐与去点书页写文字、滚动条始终隐藏、头像可点 + 隐私设置、注册八选预设头像 + 删头像 URL、弹窗高度、文档部署。
- **会话/隐私/头像**：`queries/messages.ts` listConversations 真实会话 ∪ 好友并集（虚拟项 `id=-peerId`、`is_virtual=true`）；`AvatarPicker.vue` 八宫格单选；`migrations/0013_v9_privacy.sql` 给 users 加 show_profile/show_diaries/show_resources/show_works 四列（DEFAULT 1）；`GET/POST /api/me/privacy`；隐私裁剪在 publicFeed 与 diaries/resources/works 查询与详情路由；settings 隐私卡四开关即时保存；`/u/[userId]` 三块显示「TA 将这部分设为不公开」。
- **UI**：PostCard/PostCommentItem/ConversationItem/chat 头像包 `AppSmartLink`；`tokens.css` 全局隐藏滚动条（保留滚动）；`AuthDialog` / `ContentEditorDialog` 内容区 `max-h-[calc(100vh-4rem)] overflow-y-auto`；`BookViewer` 跳转表单并入翻页控制条、删 `onBookClick` 与写文字链路；life 页书上方独立按钮「写第一篇」/「登录后写日记」。
- **本地验证**：nuxt prepare + `NODE_ENV=production npm run build` exit 0（1.15 MB / 371 kB gzip）；`db:migrate:local`（0013 ✅，5 commands）+ `db:seed:local`；`wrangler dev` 本地端到端 21 项 PASS；`wrangler deploy --dry-run` exit 0。
- **远程部署**：备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v9/zelm-study-room-before-v9.sql`（38714 字节 / 464 行 / 130 INSERT）→ apply 0013（5 commands）→ 重灌 seed → `npm run deploy` → Version ID `c17ad966-51cf-4981-9f80-c38398589332`；回滚点 v8 `3e7a7fab-c725-407c-94fc-2592b3e47842`。
- **线上复验**：核心 8 路由 200、/login /register 404；注册带头像、好友虚拟会话→发消息、隐私开关、头像跳转、profile 非法头像 422/预设 200、privacy 非布尔 400；测试账号 id=15 与数据已清理（users=4）。
- **文档**：DECISIONS v1.41（D-047）、本文件 v4.2、HANDOFF v3.7、ACCEPTANCE v3.7、IA v3.8、PROJECT_BRIEF v3.7、DATABASE v3.10、DESIGN_SYSTEM v2.7、SECRETS v1.8、README v3.7、wrangler.toml 头部注释。

## v8 阶段状态

| 阶段 | 名称 | 状态 | 说明 |
| --- | --- | --- | --- |
| v8 | 昵称+密码登录 / 注册带确认密码；去六页大标题；生活记录跳转下移；删改邮箱与人机验证入口（D-046） | done | 已上线：Version ID `3e7a7fab-c725-407c-94fc-2592b3e47842`，回滚点 v7 `4ab20e10-eac7-4a00-9493-a54a6976ec72` |

## v8 记录（done · 2026-12-25）

- **背景**：用户 m12298 —— 直接昵称密码登录、昵称密码注册（输两次确认）；生活记录跳转放书本下方、去掉「生活记录」标题，其余五页同样文字内容都去掉。
- **认证**：`login.post.ts` body `{nickname,password}`；`register.post.ts` body `{nickname,password,confirm_password}`（不一致 422、重名 409、email 占位）；`useAuth.ts` / `AuthDialog.vue` 去邮箱加确认密码。
- **数据**：`migrations/0012_v8_nickname_unique.sql`（唯一索引 idx_users_nickname，2 commands）；`me/profile` 昵称查重。
- **界面**：六页去大标题与描述（life/resources/works/tools/community/chat）；`BookViewer` 跳转表单移至书本与页码点下方；settings 删更换邮箱卡片与只读邮箱。
- **删除**：`server/api/me/email.post.ts`、`server/api/captcha.get.ts`、`server/utils/captcha.ts`；middleware 登记同步删。
- **部署**：备份 `zelm-d1-backup-v8`（35183B / 453 行 / 118 INSERT）→ apply 0012 → build（1.14 MB / 366 kB gzip）→ deploy **3e7a7fab-c725-407c-94fc-2592b3e47842**；回滚点 v7 4ab20e10-eac7-4a00-9493-a54a6976ec72。
- **线上复验**：六页 200 且 h1 空；/login /register 404；昵称登录 200、旧邮箱 422；注册 422/409/200；自动好友站长；测试账号已清理（users=4）。
- **文档**：DECISIONS v1.40（D-046）、本文件 v4.1、HANDOFF v3.6、ACCEPTANCE v3.6、IA v3.7、PROJECT_BRIEF v3.6、DATABASE v3.9、DESIGN_SYSTEM v2.6、SECRETS v1.7、README v3.6。

## v7 阶段状态

| 阶段 | 名称 | 状态 | 说明 |
| --- | --- | --- | --- |
| v7 | 改邮箱改人机验证图形验证码、不再发邮件验证码（D-045） | done | 已上线：Version ID `4ab20e10-eac7-4a00-9493-a54a6976ec72`，回滚点 v6 `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`；迁移 0011 `human_checks`（29 表）；线上复验通过 |

## v7 记录（done · 2026-12-25，人机验证改邮箱）

- **背景**：用户 m12081「改为人机验证吧，然后也不用验证邮箱了」——放弃 Resend 邮件验证码方案（此前 Resend 拒绝免费公共域名 `luminae.dpdns.org`），改邮箱 + 取消邮箱验证，决策 **D-045**。
- **数据库**：新增 `migrations/0011_v7_email_captcha.sql`（3 commands）：`human_checks`（id TEXT PK / code_hash SHA-256 / expires_at / consumed_at / attempts DEFAULT 0 / created_at）+ `idx_human_checks_expires`；`seeds/seed.sql` 开头 DELETE 增 `human_checks`（共 29 表）；本地与远程均应用（表数 28 → 29）；`email_verify_codes` 表保留不用。
- **后端**：新增 `server/utils/captcha.ts`（`createCaptcha` / `verifyCaptcha`：4 位字母数字 `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`、不区分大小写、10 分钟有效、最多 5 次尝试、通过即消费、SVG 132×44）；新增 `server/api/captcha.get.ts`（公开，30/min/IP）；重写 `server/api/me/email.post.ts`（body `{ new_email, captcha_id, captcha_code }`，10/15min/账号）；删除 `server/api/me/email-code.post.ts`；`api-readonly.ts` 移除 email-code 行；`rate-limit.ts` 换为 `captcha:issue` / `me:email-change`；`server/utils/resend.ts` 保留但无调用方。
- **前端**：`pages/settings/index.vue` 更换邮箱卡改图形验证码（挂载预取 `GET /api/captcha`、可点击 SVG 图片刷新、`#settings-email-new` + `#settings-email-captcha` maxlength 4、提交 `{ new_email, captcha_id, captcha_code }`、成功提示「邮箱已更新」并刷新验证码、失败自动换一张）。
- **关键修复**：SVG 含中文 aria-label，Worker 直接 `btoa` 抛 InvalidCharacterError 致线上 500 → `captcha.ts` 改 `TextEncoder` + `toBase64Utf8` 后重建；首次部署 Version `15da4227-7cbd-4028-b4ce-d7f196283925` → 修复后二次部署 **Version ID `4ab20e10-eac7-4a00-9493-a54a6976ec72`**。
- **本地验证**：本地迁移已最新（29 表）、`npm run db:seed:local` exit 0、`nuxt prepare` + `NODE_ENV=production npm run build` exit 0（1.15 MB / 371 kB gzip）、`wrangler deploy --dry-run` exit 0。
- **远程 D1**：备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v7/zelm-study-room-before-v7.sql`（32472 字节 / 107 INSERT）；`migrations list --remote` 仅差 0011 → apply 成功（3 commands）；未重灌 seed。
- **线上复验**：`GET /api/captcha` 200（SVG 解出 4 字符）；user1 登录 → 错码 422「人机验证不正确」→ 正确码改邮箱 200 → 复用同一 captcha 422「人机验证已失效，请刷新后重试」→ 新码改回 200；`POST /api/me/email-code` 405；核心页面 200；v6 的 Supabase 附件上传链路此前已实测 200。
- **清理**：删 `v7tmp-token.txt` / `v7tmp-verify.mjs` / `v7-build.log`，保留备份目录；Worker Secrets 为 `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET` / `RESEND_API_KEY`（后者无调用方）。
- **文档**：DECISIONS v1.39（D-045 + 索引）、本文件 v4.0、HANDOFF v3.5、ACCEPTANCE v3.5、IA v3.6、PROJECT_BRIEF v3.5、DATABASE v3.8、SECRETS v1.6、README v3.5、wrangler.toml 头部注释。
- **遗留（待用户执行）**：站长改密、按需清理演示账号；五档视口 / console / hydration 线上 headless 复测可选补测。

## v6 阶段状态

| 阶段 | 名称 | 状态 | 说明 |
| --- | --- | --- | --- |
| v6 | 去冗余头部入口 / 首页双 CTA / 生活记录唯一一本书 / 公共空间重做（去分类·双排序·真翻页·站长置顶）/ 弹窗居中 / 附件上传（Supabase Storage，迁移 0010）/ 站长推荐快捷网页 / 统一覆盖部署（D-044） | done | 已上线：Version ID `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`，回滚点 `7a8acb3c-2273-4676-abaa-d356428c42f6`（v5）；详见下方「v6 记录」 |

## v6 记录（done · 2026-12-25，统一覆盖部署）

- **背景**：v6 任务书（m11186）—— 收紧头部（去「更多」下拉 / 全屏 / 浅薄荷主题，只留 AppUserMenu + AppMobileNav）；首页双 CTA（已登录 → `/study-room/life`，未登录弹 `AuthDialog`）；生活记录只留唯一一本书且页面不出现「写一篇」；公共空间去版块分类、改 4 tab + 最新/最热排序 + 真页码分页 + 站长置顶；弹窗居中；新增附件上传（Supabase Storage，迁移 0010）；工具页「站长推荐」快捷网页区（仅 owner 可写）；默认好友回归。
- **头部**：`AppHeader.vue` 删「更多」下拉整块、全屏按钮和主题切换按钮及相应脚本（整站无「更多 / 全屏 / 浅薄荷主题」文字）；`constants/nav.ts` 只留 `userMenuItems(isAdmin)`（通知 / 我的 / 设置 / 管理后台(owner|admin)），删 `moreMenuItems`；`AppMobileNav.vue` 删「更多」分组标题；`AppUserMenu` 登录后渲染该四项；四条路径 app 跳转/路由均 200。
- **首页双 CTA**：`HomeHero.vue` 主按钮按登录态分流——已登录 `navigateTo(ROUTES.life)`，未登录 `openAuthDialog('login', ROUTES.life)`（不跳 `/login`）；首页仍单屏零滚动。
- **生活记录唯一一本书**：`pages/study-room/life/index.vue` 仅保留 `BookViewer`（删日记列表残留与任何「写一篇」文案），`create-label` 改「点书页写日记」/ 登录态「登录后写日记」；空态第一页空白可点即写当天日记。
- **公共空间重做**：`constants/community.ts` `POST_TAB_KEYS = ['latest','hot','public','mine']`（标签 最新/最热/公开内容/我的），删 `POST_SECTION_OPTIONS`；`queries/posts.ts` 增 `POST_SORTS=['latest','hot']`、`pinned` 字段、`setPostPinned`，热排 `pinned DESC, like_count+comment_count DESC, created_at DESC, id DESC`，最新 `pinned DESC, created_at DESC, id DESC`，删 following/sameSchool 分支；`pages/community/index.vue` 重写为 tab + `?page=` 可由 URL 复现的真页码（`pageNumbers` 最多 7 位，`aria-label="分页"`，无「加载更多」）；`pages/community/new.vue` 删分区单选、tags 固定 `[]`、加附件上传；`components/PostCard.vue` 标题旁「置顶」徽标；新增 `server/api/posts/[id]/pin.post.ts`（仅 owner，body `{pinned:0|1}`，否则 403「只有站长可以置顶帖子」）；`pages/community/[id].vue` owner 可置顶/取消并就地刷新。
- **弹窗居中**：`AuthDialog.vue` 与 `ContentEditorDialog.vue` 遮罩层均 `items-center` + `max-h-[calc(100vh-2rem)] overflow-y-auto`，长内容内部滚动；`BaseIcon` 无新增图标外依赖。
- **附件上传（迁移 0010）**：新增 `migrations/0010_v6.sql`（`posts.pinned` + `idx_posts_pinned_created`、`attachments` 表（`kind CHECK IN ('avatar','diary','resource','work','post')`、`storage_path UNIQUE`）、`tool_shortcuts` 表；8 commands）；`server/utils/supabaseStorage.ts`（读 `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET`（缺省 `zelm-attachments`）/ `SUPABASE_API_URL`，`event.context.cloudflare.env` 优先 `process.env` 兜底；`putObject` / `deleteObject` / `storagePublicUrl`；未配置 503「存储服务尚未配置，请联系站长」）；`server/utils/attachmentRules.ts`（5MB 上限、15 个 MIME→ext、`normalizeMime`、魔数校验 `magicMatches`、`parseKind`；`POST /api/attachments` 走 `readMultipartFormData` 校验名字/大小/魔数，`crypto.randomUUID()` 路径 + `RETURNING id`）；`server/api/attachments/[id].delete.ts`（仅本人或 owner，先删对象再删行）；`composables/useAttachmentUpload.ts`（`validatePickedFile` / `compressImage`（长边 1600 起 ×0.72 逐轮压到 400KB 内，白底 JPEG）/ 进度回调 / xhr 上传）；`components/AttachmentDropzone.vue`（拖放区 + 选文件 + 进度条 + 缩略图列表 + 移除）；`components/ContentAttachments.vue`（图片缩略图 / 其他文件下载链接）；`utils/attachments.ts`（`parseContentAttachments` / `appendAttachmentMarkers`，正文末尾单行标记 `![name](url)` / `[name](url)`，展示前剥离）；`ContentEditorDialog`（diary/work 正文尾部追加标记行、resource 上传后自动填 url、编辑时解析回显）、`DiaryDetail` / `WorkDetail` / `BookPage` / `pages/community/[id].vue` 展示时剥离标记并渲染附件；`pages/settings/index.vue` 头像区新增「从电脑选择头像」（隐藏 file input + `useAttachmentUpload` + `POST /api/me/profile` 立即保存）；`server/middleware/api-readonly.ts` / `rate-limit.ts` 登记新路径（attachments 上传 20/10min、删除 30/10min，pin 60/10min，tool-shortcuts 写 60/10min）。
- **站长推荐快捷网页**：`queries/toolShortcuts.ts` + `server/utils/shortcutRules.ts`（标题 1–30、链接 `^https?://` ≤500、排序 0–9999）+ API `GET /api/tool-shortcuts`（公开）、`POST` / `PUT /:id` / `DELETE /:id`（`requireOwner` 403「仅站长可执行该操作」）；`pages/tools/index.vue` 在 6 卡上方加「站长推荐」区（`target="_blank" rel="noopener noreferrer"`、`external` 图标），owner 可增删改（`#shortcut-title` / `#shortcut-url` / `#shortcut-sort`），其他用户只读、空态「站长还没有添加推荐网页。」，6 个子工具页不受影响。
- **默认好友回归**：`server/api/auth/register.post.ts` 新注册自动 `INSERT OR IGNORE friendships (user_a_id, user_b_id, created_at) VALUES (1, created.id, now)`；线上注册临时账号后 `GET /api/friends` 返回 `[1]`，随后重灌 seed 复位。
- **本地验证**：`npm run db:migrate:local` 已最新；`npm run db:seed:local` exit 0；`npx nuxt prepare` + `NODE_ENV=production npm run build` exit 0（`.output` 1.15 MB / 371 kB gzip）；`npx wrangler deploy --dry-run` exit 0（`env.DB` zelm-study-room / `env.ASSETS` / `SITE_ENV=production`）；首构建 `Cannot resolve "../utils/db" from "server/api/tool-shortcuts/index.get.ts"` 已修为 `../../utils/db`。
- **远程 D1**：备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v6/zelm-study-room-before-v6.sql`（30321 字节 / 399 行 / 95 INSERT）；`whoami` 成功；`migrations list --remote` 仅差 `0010_v6.sql` → `apply` 成功（8 commands）；`db:seed:remote` 重灌 v6 seed（u=4、d=0、r=0、w=0、p=3、att=0、sc=0、fr=5、s=0，pinned=0，announcements active=0，nav.items 7 项）。`auth-db` 未触碰。
- **部署**：`npm run deploy` exit 0 → 首次 Version ID `bc752f4f-64f4-4ded-aebe-f9963bc38e08`（2026-12-25T06:43:09Z）；文案修正后重建并二次 `wrangler deploy` → 线上 Version ID `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`；回滚点 `7a8acb3c-2273-4676-abaa-d356428c42f6`（v5），更早 `9e94d060-b69b-4888-8f80-83a4d583b09f`（v4）/ `87a18f81-d98d-458f-95d7-489b0c0f2ac0`（v3）；域名与 Worker 名不变。
- **线上复验**：200——`/` `/tools` 与 6 子页 `/community`（`?tab=hot` `?tab=public`）`/community/1` `/study-room/life` `/study-room/resources` `/study-room/works` `/api/public-feed` `/api/tool-shortcuts` `/api/announcements` `/api/posts?tab=latest` `/api/posts?sort=hot`；404——`/tree-holes` `/time-capsules` `/login` `/register` `/nope-404`、`GET /api/attachments`；断言——首页无「更多 / 全屏 / 浅薄荷主题」与「研友自习室」、life 无「写一篇」、tools 含「站长推荐」与 6 链接、community 四 tab 且无「加载更多」、public-feed 返回 items 数组、tool-shortcuts 空数组；权限——匿名写 401、普通用户 user1 置顶 403「只有站长可以置顶帖子」、快捷网页写 403「仅站长可执行该操作」、user1 `GET /api/friends` 200、`?tab=mine` 200、`GET /api/users/1` 200；上传——登录 user1 multipart 上传返回 503「存储服务尚未配置，请联系站长」。
- **清理**：`C:/Users/17632.YU-7/.dsh/v6tmp`（提取令牌脚本与备注）与 `v6-build.log` 删除；保留备份目录 `zelm-d1-backup-v6`；全仓 `grep -E 'cfat_|SUPABASE_SERVICE_ROLE_KEY=ey' ` 0 命中；无 `tools/` 目录、无残留后台进程；令牌仅经进程内存注入未落盘未回显。
- **文档**：DECISIONS v1.38（D-044 + 索引）、本文件 v3.9、HANDOFF v3.4、ACCEPTANCE v3.4、IA v3.5、PROJECT_BRIEF v3.4、DATABASE v3.7、DESIGN_SYSTEM v2.5、SECRETS v1.5、README v3.4、wrangler.toml 头部注释（新 Version ID + 回滚点，字段未动）。
- **遗留（待用户执行）**：① Supabase 建公开 bucket `zelm-attachments` 并在 Workers 配 `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`（+ 可选 `SUPABASE_BUCKET`），否则附件 / 头像上传接口保持 503；② Resend 两项仍未配置（改邮箱 503）；③ 站长改密与清理演示账号；④ 五档视口 / console / hydration 的 headless 浏览器复测本轮未在线上重跑（本地 v4/v5 已有记录，v6 轮仅做 HTTP 与 API 复测）。

## v5 阶段状态

| 阶段 | 名称 | 状态 | 说明 |
| --- | --- | --- | --- |
| v5 | 站长 Zelm 与默认好友 / 去时光胶囊·情绪树洞 / 登录注册改弹窗 / 首页单屏 / 生活记录直接是书并删打卡 / 公共空间四分类 / 聊天搜索加好友 / 工具拆页 / 统一覆盖部署（D-043） | done | 已上线：Version ID `7a8acb3c-2273-4676-abaa-d356428c42f6`，回滚点 `9e94d060-b69b-4888-8f80-83a4d583b09f`（v4）；详见下方「v5 记录」 |

## v5 记录（done · 2026-12-24，统一覆盖部署）

- **背景**：v5 任务书（m10551）合并上轮未执行的 v4 部署 + 站长 Zelm / 新密码 / 默认好友三项 + 7 条新修改，先本地全做完再一次性部署（避免反复重灌 D1 与多次上线）；决策编号 **D-043**（D-042 已被 v4 部署轮占用）。
- **站长与默认好友**：`seeds/seed.sql:74` 站长 `admin@example.com` 昵称 `Zelm`，密码哈希由 `OWNER_INITIAL_PASSWORD` 环境变量生成（PBKDF2-SHA256 / 100000 / 16 字节盐；新通过旧失败，明文不落盘）；`friendships` seed 5 行含 (1,2)(1,3)(1,4)(2,3)(2,4)；`server/api/auth/register.post.ts` 新注册（`created.id !== 1`）自动 `INSERT OR IGNORE INTO friendships (user_a_id, user_b_id, created_at) VALUES (1, newId, now)`，失败不影响主流程；旧占位口令在全仓文档/代码/seed 清零。
- **取消时光胶囊与情绪树洞**：删 `pages/time-capsules/`、`pages/tree-holes/`、`queries/capsules.ts`、`queries/treeHoles.ts`、`components/CapsuleCard.vue`、`TreeHoleCard.vue`、`server/api/time-capsules/**`、`server/api/tree-holes/**`；`constants/routes.ts` 删 timeCapsules/treeHoles 与 ROUTE_AUTH_META 项；`constants/nav.ts` 去两项与 capsule/tree 图标；`constants/profile.ts` 仅留 PROFILE_*；`constants/admin.ts` 与 `queries/admin.ts`、`types/content.ts` 收敛 AdminContentType = 'posts' | 'comments'，后台内容管理两 tab；`seeds/seed.sql` 不再写两表示例（DELETE 与表结构保留，不加迁移）；`constants/states.ts` 删 TC-1/TH-1。
- **登录注册弹窗**：新增 `composables/useAuthDialog.ts`（`useState('auth-dialog')` 状态 {open,mode,redirect,notice}、`openAuthDialog(mode, redirect, notice)`、`closeAuthDialog`、`switchAuthDialogMode`）与 `components/AuthDialog.vue`（Teleport body、role=dialog aria-modal、登录/注册 tablist、字段 #auth-nickname/#auth-email/#auth-password、Esc 关闭、遮罩点击关闭、焦点循环与归还、登录后 `safeRedirectPath` 跳转否则受保护路径 reload）；`layouts/default.vue` 挂载一次。删 `pages/login.vue`、`pages/register.vue`、`middleware/guest.ts`、`constants/routes.ts` 的 AUTH_ROUTES / GUEST_ONLY_PATTERNS / isGuestOnlyPath / loginRedirectPath；`middleware/auth.ts` 未登录改 `openAuthDialog('login', to.fullPath); return` 留在当前页；`AppUserMenu` / `HomeHero` / `community` / `[id]` / `u/[userId]` / `resources` / `works` / `settings` 触发点全部改弹窗；`/login` `/register` 404。
- **首页单屏**：`pages/index.vue`（v5 单屏，删第二屏「敬请期待」、切换状态机、圆点与按钮、HomeComingSoon（组件已删））；`assets/css/tokens.css` 的 .home-deck/.home-track/.home-panel 简化为 `.home-deck { width: 100% }`；保留随机 slogan、倒计时 2027-12-18、五档视口纵向零滚动。
- **生活记录直接是书 + 删打卡**：`pages/study-room/life/index.vue` 直接渲染 `BookViewer`（新增 `createLabel` prop 与 `create` emit / `onBookClick`：点书页或空书提示打开 `ContentEditorDialog`）；删 DiaryListView 与打卡区（CheckinBoard/CheckinOverview/CheckinDuration/SkeletonCheckinBoard 已删）、`queries/checkins.ts`、`server/api/checkins.get.ts`、`server/api/checkin-items.get.ts`、`queries/index.ts` 导出、`types/content.ts` Checkin* 类型与 `UserStats.checkin_days`、`queries/profiles.ts` 打卡统计、`StatsGrid` 打卡项、`BadgeCard` checkin_streak 文案分支；`seeds/seed.sql` 清 checkin_items/checkins 示例 insert（DELETE 与表保留）；`constants/states.ts` 删 L-2/L-3。
- **公共空间分类**：`constants/community.ts` POST_SECTION_OPTIONS = ['学习','娱乐','生活','交流']；`pages/community/new.vue` 选项与 tags 写入自动跟随；`seeds/seed.sql` 帖子 tags 改「交流/使用说明」「学习/求助」「学习/进度」。
- **聊天页搜索加好友**：新增 `queries/users.ts` `searchUsersForFriend(db, viewerId, query)` 与 `server/api/users/search.get.ts`（要求登录；公开字段 id/nickname/avatar_url/signature + relation friend|pending|none；排除自己与双向黑名单；站长 id=1 排前；LIMIT 10；q 为空 400）；`server/middleware/rate-limit.ts` 加 users:search 30/min/uid；`pages/chat/index.vue` 会话区顶部搜索框 #chat-user-search（300ms 防抖）+ 结果项「已是好友 / 已申请 / 加好友」（POST /api/friend-requests）。
- **工具拆页**：`pages/tools/index.vue` 改 6 卡窗格；新增 `pages/tools/{pomodoro,stopwatch,todo,week-plan,breathing,countdown}.vue`（每页「返回工具」，倒计时读 site_config['home.countdown.date']）；新增 `composables/useToolStore.ts`（`useToolPrefix()` 键 `dsh_tools:{userId|guest}:{tool}`、`useToolStore(key, fallback)`、`toolUid`、`fmtClock`、`WEEK_DAYS`）；`nuxt.config.ts` meta description 更新。
- **本地验证**：`npx nuxt prepare` + `NODE_ENV=production npm run build` exit 0（1.11 MB / 355 kB gzip）；`wrangler deploy --dry-run` exit 0；本地 D1 0000–0009 已最新，v5 seed（users 4、id1 Zelm、diaries/resources/works 0、posts 3、friendships 5、checkins/time_capsules/tree_holes 0、announcements active 0、site_config 10 键）；E2E 50 PASS / 0 FAIL；Edge CDP 实机五档零纵向滚动、弹窗登录、写日记、聊天搜索、四分类、6 工具页、console error 0。
- **远程 D1**：备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v5/zelm-study-room-before-v5.sql`（34793 字节 / 427 行 / 123 INSERT）；`whoami` 成功；`migrations list --remote` → No migrations to apply（0000–0009 已在）；`db:seed:remote` 重灌并两次复位确认（线上冒烟中注册的测试用户已清掉）：users 4、sessions 0、rate_limits 0、email_verify_codes 0、friendships 5、posts 3、diaries/resources/works 0、checkins/time_capsules/tree_holes 0、announcements active 0、site_config 10 键。
- **部署**：`npm run deploy` exit 0 → Version ID **7a8acb3c-2273-4676-abaa-d356428c42f6**（2026-12-24T11:42:38Z）；回滚点 **9e94d060-b69b-4888-8f80-83a4d583b09f**（v4 线上），更早 87a18f81-d98d-458f-95d7-489b0c0f2ac0（v3）、6fa07333-049d-4e7f-b01f-94e449c962e1；域名 https://luminae.dpdns.org 与 Worker zelm-postgraduate-study-room 不变；`auth-db` 未动。
- **线上复验**（live.mjs，30 PASS / 1 FAIL 为口径）：/ 200 无敬请期待/在线人数/最近生活记录/打卡；/tools 与 6 子页 200；/community?tab=public 200；/api/public-feed 200；/api/users/search 未登录 401；/time-capsules /tree-holes /login /register /friends 404；未登录 /chat /settings /me /notifications /community/new /admin 200 + auth-dialog；/api/announcements items []；线上注册临时用户成功且 /api/friends 含 Zelm、search Zelm relation friend、无邮箱泄露（随后已 seed 复位）。
- **清理**：本地 D1 重灌并清 sessions/rate_limits/email_verify_codes；远程再 seed 复位；v5tmp（含 tok.txt、edge-profile*、脚本、newid.txt）用 node fs.rmSync 删除；dev 后台 job 结束；令牌只经进程环境变量注入、不回显不落盘，全仓 `grep cfat_` 0 命中；新初始密码明文不在仓库/文档/记忆。
- **文档**：DECISIONS v1.37（D-043 + 索引）、本文件 v3.8、HANDOFF v3.3、ACCEPTANCE v3.3、IA v3.4、PROJECT_BRIEF v3.3、DATABASE v3.6、DESIGN_SYSTEM v2.4、SECRETS v1.4、README v3.3、wrangler.toml 头部注释（新 Version ID + 回滚点，字段未动）。
- **遗留（待用户执行）**：站长改密；按需清演示账号；配置 Resend 两项（当前 email-code 503）；`OWNER_INITIAL_PASSWORD` / `CLOUDFLARE_API_TOKEN` 环境变量本轮未注入，令牌恢复自会话日志仅内存使用（已清理临时文件）。

## v4 阶段状态

| 阶段 | 名称 | 状态 | 说明 |
| --- | --- | --- | --- |
| v4 | 首页一屏化 / 工具页 / 个人空间与公共空间收口 / 资料四科目（迁移 0009）/ 书本摊开双页 | done | 已上线（Version ID `9e94d060-b69b-4888-8f80-83a4d583b09f`，回滚点 `87a18f81-d98d-458f-95d7-489b0c0f2ac0`）；部署轮见 D-042 |
| v4 部署 | 远程备份 + 补 0009 + seed 重灌 + 部署 + 线上复验 + 站长 Zelm / 初始密码环境变量注入 / 注册自动加站长好友 | done | 详见下方「v4 部署轮记录」 |

## 当前

- 当前阶段：v6 已上线（https://luminae.dpdns.org，Worker `zelm-postgraduate-study-room`，Version ID `e9e7048c-a24d-4ea0-bba2-6d471bc5cb74`，回滚点 `7a8acb3c-2273-4676-abaa-d356428c42f6`（v5），更早 `9e94d060-b69b-4888-8f80-83a4d583b09f`（v4）/ `87a18f81-d98d-458f-95d7-489b0c0f2ac0`（v3）/ `6fa07333-049d-4e7f-b01f-94e449c962e1`）；v1–v6 全部收口
- 下一步（待用户执行）：① 需要附件 / 头像上传时在 Supabase 建公开 bucket `zelm-attachments` 并在 Workers 配置 `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`（+ 可选 `SUPABASE_BUCKET`），否则 `POST /api/attachments` 保持 503；② 需要改邮箱时在 Workers 配置 `RESEND_API_KEY` + `RESEND_FROM_EMAIL`（当前 `POST /api/me/email-code` 503）；③ 站长 `admin@example.com`（Zelm）按需在 `/settings` →「账号安全 → 修改密码」改密、清理 `user1/2/3@example.com` 演示账号与示例帖子
- 约束：未经用户确认，不新增依赖、不改技术栈；每轮只推进一个阶段，完成即输出四项汇报并停（本会话已进入值守收尾，无新任务时保持现状）

## v4 部署轮记录（done · 2026-12-24）

- **远程 D1**：备份 `C:/Users/17632.YU-7/.dsh/zelm-d1-backup-v4/zelm-study-room-before-v4.sql`（37519 字节 / 435 行 / 132 INSERT）；`migrations list --remote` 仅差 `0009`，`apply` 成功（9 commands）；`d1 execute DB --remote --file seeds/seed.sql` 重灌 v4 seed（rows_written 347、num_tables 27）→ users 4、diaries 0、resources 0、works 0、announcements active 0、friendships 5、friend_requests 2、messages 4、site_config 10、nav.items 7 项含 tools、home.countdown.date 2027-12-18、owner 昵称 Zelm。`auth-db` 未触碰。
- **站长与好友**：`seeds/seed.sql` 站长昵称改 `Zelm`、密码哈希改为 `OWNER_INITIAL_PASSWORD` 环境变量注入后生成的 PBKDF2-SHA256/100000/16 字节盐（自检：新密码通过、旧密码失败）；`friendships` 补 `(1,2)` `(1,3)` `(1,4)`；`server/api/auth/register.post.ts` 新注册（`created.id !== 1`）自动 `INSERT OR IGNORE` `(1, newId)`，失败不影响注册、不产生 `friend_requests` / 通知。文档中旧占位密码全部改为「初始密码由环境变量注入、上线后改密」（全仓 grep 0）。
- **构建与部署**：`npx nuxt prepare` + `NODE_ENV=production npm run build` exit 0（1.19 MB / 372 kB gzip）；`npx wrangler deploy --dry-run` exit 0；`wrangler deploy` exit 0 → Version ID `9e94d060-b69b-4888-8f80-83a4d583b09f`（回滚点 `87a18f81-d98d-458f-95d7-489b0c0f2ac0`）。
- **线上复验**：/ /tools /community /community?tab=public /study-room/life /study-room/resources /study-room/works /login /register 200；/chat /settings /admin 302；未知路径 404；首页无研友自习室 / 最近生活记录 / 在线人数，含 Zelm；/api/public-feed 200 空；/api/announcements 200 空；未登录写接口 401。追加断言：admin@example.com + 新密码登录 200、昵称 Zelm、旧密码 401、/api/admin/users 200；站长 /api/friends = [4,3,2] 不含自己；注册临时账号 id=11 后其 /api/friends = [1]。测试账号与会话已清理（users 4、friendships 5、sessions 0）。
- **文档**：DECISIONS v1.36（D-042 + 索引）、本文件 v3.7、HANDOFF v3.2、ACCEPTANCE v3.2、IA v3.3、PROJECT_BRIEF v3.2、DATABASE v3.5、SECRETS v1.3、README v3.2、wrangler.toml 头部注释（新 Version ID + 回滚点，字段未动）。
- **遗留（待用户执行）**：站长改密；清理演示账号；配置 Resend 两项。

## v4 记录（done）

- **背景**：v4 任务书（m09278）——首页一屏化 + 新增工具页 + 三类列表页只留「我的空间」+ 公共空间新增「公开内容」tab + 资料库回归四科目 + 书本摊开双页 + 清理装饰性内容。
- **导航**：`ROUTES.tools = '/tools'`、`PRIMARY_NAV_KEYS` / `DEFAULT_NAV_ITEMS` 7 项（增「工具」）、`ROUTE_AUTH_META.tools`；`AppHeader.vue` 主导航 / 更多 / 月亮断点 `lg → xl`（1024 用移动端菜单，1280 起 7 项无溢出），`AppMobileNav.vue` 面板 `xl:hidden`。
- **站点配置收敛**：删 `home.hero.title` / `footer.note` / `online.fallback` / `community.recommend.rule` 四键（types/content.ts、constants/site-config.ts、constants/admin.ts、queries/site-config.ts、server/api/admin/site-config/index.post.ts、components/SiteConfigForm.vue、seeds/seed.sql 全链同步）；`home.countdown.date` = `2027-12-18`。
- **首页**：删 `AnnouncementBar` 与公告拉取、删「最近的生活记录」区块与 `onlineCount`；`HomeHero` 去 🔥/⚡/HomeFeatureStrip/HomeOnlinePill；`HomeComingSoon` 仅留「敬请期待」+ 返回按钮；`layouts/default.vue` 对 `route.path === '/'` 收紧 main 内边距；`AppFooter` 极简一行 `© {year} {site.title}`；删除 `HomeFeatureStrip.vue` / `HomeOnlinePill.vue` / `LatestDiaries.vue`。五档视口实测首页零纵向滚动（375×667 / 768×1024 / 1024×768 / 1280×800 / 1440×900），分屏切换后第二屏仍零滚动。
- **工具页**：新增 `pages/tools/index.vue`，6 工具（番茄钟 / 正计时 / 待办 / 周计划 / 4-7-8 呼吸 / 考研倒计时卡默认 2027-12-18 东八区），全存 localStorage（`dsh_tools:{userId|guest}:`），1 秒 tick + deep watch 写回 + onBeforeUnmount 清理，零新依赖零后端接口。
- **三列表页只留我的空间**：`pages/study-room/{life,resources,works}/index.vue` 去 `ContentScopeTabs` 与公开/我的双请求，仅 `?scope=mine`（`immediate: loggedIn`），未登录渲染引导卡片（生活记录「登录后可以写日记，并管理自己的内容。」+ 去登录按钮）；标题改「我的日记」「我的空间 · 全部资料 / 资料 · X」「我的空间 · 全部项目作品」；`owner` 固定 true；删除 `components/ContentScopeTabs.vue`。
- **公共空间公开内容 tab**：`POST_TAB_KEYS` 增 `'public'`（标签「公开内容」）；新增 `queries/publicFeed.ts` `listPublicFeed`（三表 `published=1 AND is_public=1` 的 UNION ALL 分页 + 按 kind 批量取详情保序）与 `server/api/public-feed.get.ts`；`pages/community/index.vue` 删 `AnnouncementBar`，public tab 走 `/api/public-feed` 并按 kind 渲染 `DiaryCard` / `WorkCard` / `ResourceList`（帖子仍 `PostCard`），空态「同学们把日记、资料或项目作品设为公开后会出现在这里。」无发帖按钮；`/api/posts?tab=public` 仍 400（前端不走）。
- **资料库四科目（迁移 0009）**：`migrations/0009_v4_resource_subjects.sql` 重建 resources（subject CHECK politics/english/math/major，映射 stats→math、cs408→major，保留 user_id FK / is_public / tags json_valid / published，重建 4 索引），本地 apply 2 commands ✅；`SubjectCode` / `DEFAULT_SUBJECTS` / `POST_SECTION_OPTIONS` 四科；`ContentEditorDialog` 默认与兜底改 `'politics'`；`POST /api/resources` 传 `stats` 被 400 拒绝（实测）。
- **书本摊开双页**：`BookViewer.vue` 重写（每屏 2 页、`.book-spine` + `.book-leaf--left/right` + `.book-blank`、控制条「上一页 / 第 X / N 页 · 标题 / 下一页」+ 页码点、键盘 ←→ Home End，`enhanced` 仍由 matchMedia 控制，SSR 与触屏降级 `.book-fallback`）；`BookPage.vue` 重写（正文整体 `<NuxtLink replace>` 进详情，owner 时顶部 `.book-page-action` 编辑 / 公开|私有 / 删除）；`tokens.css` 增 `--book-paper-tint` / `--book-gutter-shadow` / `--book-rule-line`，纸页横线 repeating-linear-gradient 无内联 style；两个详情页移除顶部 `ContentOwnerActions` 块，改由书本页 `@edit/@toggle/@remove` 驱动并 refresh。
- **公告与种子**：`seeds/seed.sql` 的 announcements 全部 `active = 0`；diaries / resources / works 三表示例 INSERT 删除只留注释；posts 2/3 改数学/专业课。
- **验证**：`npx nuxt prepare` + `NODE_ENV=production npm run build` exit 0（1.19 MB / 371 kB gzip）；`npx wrangler deploy --dry-run` exit 0；本地 dev 3020 API/SSR 脚本 31 PASS / 2 FAIL（2 FAIL 为 SSR 断言双页 DOM，客户端实测通过）；Edge CDP 1440×900 实测日记与作品详情页 book-root / book-spread / book-leaf--left/right 存在、book-fallback 不存在、左右页各一组作者按钮、右页正文链到下一本、控制条文案正确、JS 异常与 console.error 0；`pages/` `components/` 内联 `style="` 0 命中；现役代码无 stats/cs408 科目枚举残留（`UserStats.stats` 字段名不算）；界面无 🔥⚡✨💖。
- **遗留**：`/api/posts?tab=public` 未登记（前端不走）；本地 D1 已重灌 seed 并清 rate_limits / email_verify_codes / sessions。**该轮已于 2026-12-24 上线（见上「v4 部署轮记录」与 D-042）。**

## v3 V5 记录（done）

- **远程 D1**：`npx wrangler d1 migrations apply DB --remote` 应用 0006_v3_content_ownership / 0007_v3_rate_limit / 0008_v3_email_verify（各 3 commands；再次 list →「No migrations to apply」）。`npx wrangler d1 execute DB --remote --file seeds/seed.sql` → rows_written 434、num_tables 27；抽查 site.title = Zelm Postgraduate Room、nav.items 6 项、home.hero.title = 坐下来、users 4、posts 3、diaries 5、resources 5、works 4、announcements 2、badges 9、rate_limits 0、email_verify_codes 0。未动 `auth-db`。
- **构建与部署**：`NODE_ENV=production npm run build` exit 0；`npx wrangler deploy --dry-run` exit 0；`npm run deploy` exit 0 → Version ID `87a18f81-d98d-458f-95d7-489b0c0f2ac0`（回滚点 `6fa07333-049d-4e7f-b01f-94e449c962e1`；更早 `35dc01d4-13c2-46e5-bba3-d7dc9798173c`）。Worker `zelm-postgraduate-study-room`，自定义域 https://luminae.dpdns.org 不变。
- **线上路由**：/ /study-room/life /study-room/resources /study-room/works /community /community/1 /tree-holes /u/2 /login /register 200；/friends 404；/community/9999、/u/99999 404；/me /settings /chat /admin 302 → 登录；/images/avatars/avatar-1..8.svg 200。
- **线上 API E2E**（40 PASS / 5 FAIL，FAIL 均为脚本口径）：匿名 diaries/resources/works 不含草稿 / 私有且草稿详情 404；注册 A/B/C 200；user1 登录；非好友建会话 201、发消息 201；B 拉黑 A 后 A 发消息 403、B 建会话 403；改密旧密码 422 / 弱 422 / 成功 200 / 当前与其他设备会话 401 / 旧密码登录 401 / 新密码 200；email-code 503「邮件服务尚未配置，请联系站长」；改密第 6 次 429 + Retry-After、GET 不受限流、PUT 405；owner admin/users 200、site-config 200，普通用户 403；未登录受限接口 401。FAIL 说明：① 脚本建日记未传 date 返回 400「日期格式不正确」，补 date 后 6 项全过；② 改密第 5 次 422 因前序注册 / 登录共用 IP 已计 `me:password:ip`（预期 IP 维度）；③ 线上 `GET /api/me/password` 为 404（dev 405），均不受限流。
- **线上浏览器 E2E**（Edge CDP）：首页 hydration 完成、`<title>` 含 Zelm Postgraduate Room、无「研友自习室」、无 💖、公告卡「欢迎来到 Zelm Postgraduate Room」「考试季小提示」、导航 6 项无好友；点「项目作品」→ /study-room/works 且 history.length 不增长；back 到 about:blank；UI 登录 user1 成功；/settings 含 修改密码 / 更换邮箱 / 黑名单、8 个预设头像按钮且图片加载；/chat 文案正常；JS exception 0、console.error 0、hydration 0（user1 访问 /admin 渲染 error.vue「页面暂时打不开」+ 预期 403 记录；16 PASS / 1 FAIL 即此口径）。首页 h1 为固定品牌名（HomeWordmark），`home.hero.title` 存于 site_config 不渲染（既有行为）。
- **文档总升版**：PROJECT_BRIEF v3.0、IA v3.1（终版）、HANDOFF v3.0、ACCEPTANCE v3.0、README v3、DECISIONS v1.34（D-040 + 索引行）、本文件 v3.5、SECRETS v1.2（§2.1 线上未配置 + §8 v3 部署摘要）、wrangler.toml 头部注释（新 Version ID + 回滚点，字段不动）；DATABASE v3.3（§19 文档索引对齐终版）/ DESIGN_SYSTEM v2.2 维持。
- **收尾**：临时令牌 b64 文件与 `v5tmp` 已删；线上测试数据用远程 seed 复位（users 4 / posts 3 / diaries 5 / works 4 / rate_limits 0 / email_verify_codes 0 / sessions 0）。
- **遗留（待用户执行）**：线上站长初始密码待改（改密入口 /settings 已上线）；演示账号按需清理；Resend 两项未配置（改邮箱发码 503）。

## v3 V4 记录（done）

- **改动文件（迁移 / 后端）**：新增 `migrations/0008_v3_email_verify.sql`（`email_verify_codes` + `idx_email_verify_email`；本地 apply 3 commands 成功）。新增 `server/utils/resend.ts`（`isMailConfigured` / `assertMailConfigured` 503 / `sendMail` 原生 fetch 调 Resend / `sendVerificationCode`；密钥只从 `event.context.cloudflare.env` 或 `process.env` 读）。新增 `server/api/me/password.post.ts`（旧密码校验 422、强度 422、新旧相同 422、更新哈希、`DELETE FROM sessions WHERE user_id = ?` 含当前、`clearSessionCookie`）。新增 `server/api/me/email-code.post.ts`（6 位码 `hashToken` 存 hash、TTL 10 分钟、旧码作废、503 未配置）。新增 `server/api/me/email.post.ts`（未消费/过期/attempts≥5 → 429/错码 422/占用 409、`db.batch` 更新 email + consumed_at、返回 user 不轮换会话）。`server/utils/auth.ts` `timingSafeEqual` 导出；`types/content.ts` `D1DatabaseLike.batch()`。`server/middleware/api-readonly.ts` 登记三 POST 路由；`server/middleware/rate-limit.ts` 登记 password 5/15min/uid、email-code 5/h/uid + 10/h/IP、email 10/15min/uid。
- **改动文件（前端 / 资源）**：新增 `public/images/avatars/avatar-1.svg` … `avatar-8.svg`（手写 96x96 SVG）。`pages/settings/index.vue`：8 个预设头像 `<button>`（`aria-label="预设头像 N"`、`aria-pressed`、选中高亮）、修改密码表单（#settings-pwd-current/next/confirm + 可见切换，成功跳 `/login?notice=...` replace）、更换邮箱表单（#settings-email-new + 发送验证码 + 60s 倒计时 + #settings-email-code，503 禁用提示）。`pages/login.vue`：读 `route.query.notice` 渲染 role=status 提示条。
- **文档**：`docs/DECISIONS.md` v1.33（D-039 + 索引行）、`docs/DATABASE.md` v3.2（§2 表 26、§4.5 账号安全流程、§4.6 email_verify_codes、§14 索引、§18/§19）、`docs/SECRETS.md` v1.1（§2.1 Resend 两项 + §3.1 改密入口说明）、本文件 v3.4。
- **验证（本地 D1 + dev 3020 + mock Resend）**：
  - 迁移与 seed：`wrangler d1 migrations apply DB --local` 成功（0008，3 commands）；seed 重灌 exit 0；users 4 行、email_verify_codes 0 行。
  - API 测试 1（22 项）：三路由未登录 401；PUT /api/me/password 405 且 Allow 含 POST；旧密码错 422「当前密码不正确」、弱 422、新旧相同 422；改密 200 清 cookie；旧会话 A 与其他设备会话 B 均 401；旧密码登录 401、新密码 200；Resend 未配置 email-code 503「邮件服务尚未配置」；邮箱格式 422 / 同当前 422 / 被占用 409。
  - API 测试 2（21 项，mock Resend 127.0.0.1:3099）：发码 200、mock 收到 from/to/主题含验证码/Authorization Bearer；验证码 6 位；错码 422、非 6 位 422、正确码改邮箱 200 且 `/api/auth/me` 新邮箱；重复使用 422（consumed）；旧邮箱登录 401、新邮箱 200；过期码（SQL 拨 expires_at）422「验证码已过期」；重发后旧码 422 新码 200；连错 5 次后正确码 429。
  - API 测试 3（22 项）：password 5 次 422 后第 6 次 429 + Retry-After，GET/PUT 不受限流；email-code 账号 5 次 200 第 6 次 429、IP 两账号合计第 11 次 429；email 校验第 11 次 429；未登录 401 不消耗额度。
  - 浏览器 E2E（Edge CDP 9337，23 PASS / 1 FAIL 为故意 422 请求产生的 network log，非 JS 异常）：8 预设头像按钮与图片加载、`aria-pressed` 切换、写入 `avatar-3.svg`、保存资料「资料已保存」、服务端 avatar_url 已存、`/me` BaseAvatar 渲染、手填站内路径与 https URL 仍可用；当前密码错 UI 提示、两次不一致提示、密码可见切换、改密成功跳 `/login` 且提示「密码已修改，请重新登录」、改密后访问 `/settings` 回 `/login`、新密码 UI 登录成功；发送验证码提示与倒计时、mock 验证码、改邮箱成功「邮箱已更新」、只读邮箱显示新邮箱。
  - `npx nuxt prepare` exit 0；`NODE_ENV=production npm run build` exit 0；`npx wrangler deploy --dry-run` exit 0；§5.3 grep 仅 `components/BookViewer.vue:154` 历史 `style="`，`getDb|\.prepare` 0 命中。
- **遗留**：改邮箱不轮换会话；验证码邮件仅纯文本；Resend 真实密钥未配置（线上 503）；注册邮箱验证待后续；本地 D1 含 E2E 数据（可重灌 seed）；`C:/Users/17632.YU-7/.dsh/v4tmp` 临时脚本已清理。

## v3 V3 记录（done）

- **改动文件（迁移 / 限流）**：新增 `migrations/0007_v3_rate_limit.sql`（`rate_limits(key TEXT PRIMARY KEY, count INTEGER NOT NULL, window_start INTEGER NOT NULL)` + `idx_rate_limits_window`；本地 apply 3 commands 成功）。新增 `server/utils/rate-limit.ts`（`RateLimitRule{windowMs,max,ipMax?}`、`checkRateLimit(event,scope,rule,account?)`：`getRequestIP(event,{xForwardedFor:true})`，key `scope:ip:<ip>` / `scope:uid:<uid>`，D1 `INSERT ... ON CONFLICT(key) DO UPDATE ... RETURNING count, window_start`，超限 `setResponseHeader Retry-After` + 429「操作过于频繁，请稍后再试」）。新增 `server/middleware/rate-limit.ts`（字典序在 `api-readonly.ts` 之后）：register 5/h/IP；login 10/15min/IP + 10/15min/账号（email 小写）；posts 20/10min/uid（未登录直接 return）；conversations 与 conversations/:id/messages 30/min/uid + 20/min/IP。
- **改动文件（私信放开）**：`queries/messages.ts`（移除 `areFriends` 门槛与 import，`getOrCreateConversation` 仅保留 `isBlockedBetween`；`sendMessage` 增 `blocked` 分支，用 `peerOf` + `isBlockedBetween` 拦截既有会话发送）、`server/api/conversations/index.post.ts`（删 `not_friends` 分支与兜底）、`server/api/conversations/[id]/messages.post.ts`（blocked → 403「你们之间存在拉黑关系」）、`pages/chat/index.vue`（文案与 withError fallback）。
- **改动文件（全站 replace）**：`components/AppSmartLink.vue`（增 `replace` prop 并在内部 NuxtLink 透传——`navigate(e,{replace:true})` 在 custom 分支被忽略）；所有 `<NuxtLink>` 加 `replace`（BaseButton / BaseLink / DiaryCard / PostCard / WorkCard / NotificationItem / me/index / admin/index / study-room 三 index 等 11 文件）；`navigateTo` 全部加 `{ replace: true }`（AppUserMenu、u/[userId]×3、tree-holes×3、community/[id]×2、community/new、works/[slug]、works/resources/life index、life/[slug]）；notifications `router.push` → `router.replace`；`components/HomeHero.vue` 两个站内 CTA `:href` → `:to`（原 `<a>` 会 push）。
- **文档**：`docs/DECISIONS.md` v1.32（D-038 + 索引行）、`docs/DATABASE.md` v3.1（§2 表 25 rate_limits、§7.3 权限、§14 索引、§18 限流结论、§19 版本）、本文件 v3.3。
- **验证（本地 D1 + dev 3020）**：
  - 迁移与 seed：`wrangler d1 migrations apply DB --local` 成功（0007，3 commands）；`wrangler d1 execute DB --local --file seeds/seed.sql` exit 0。
  - 私信矩阵（`tools/_v3_api.mjs`，32 项）：非好友建会话 201、发消息 201、黑名单双向 403、self 400、不存在用户 404、非会话成员 403 均通过；其中「messages account dim」首次 FAIL 系测试脚本自身（u4 在会话 9 已超 30），单独用 `_dbg.mjs` 重测第 31 次 → 429 + Retry-After 35，符合预期。
  - 限流：register 6 次 → 429；login IP 与账号两档均 429；posts 21 次 → 429；conversations / messages 账号 30 次与 IP 20 次均 429 + `Retry-After`；`UPDATE rate_limits SET window_start = window_start - 120000` 后再次发送 201（窗口恢复）；GET 与未登记写方法（405）不受影响。
  - 浏览器历史栈（无头 Edge CDP，`_hist.mjs`）：登录成功 replace 后 `history.length=2`；站内点击 /community → /study-room/resources → /study-room/works → /chat → /study-room/life → / 均保持 `history.length=2`；`history.back()` 直接到 about:blank（离站）。console/exception 0。`chat?with=4` 非好友直达可用。
  - `npx nuxt prepare` exit 0；`NODE_ENV=production npm run build` exit 0；`npx wrangler deploy --dry-run` exit 0。
  - §5.3 grep：pages/components/layouts 仅 `components/BookViewer.vue:149` 历史 `style="`；`getDb|.prepare` 0 命中。
- **遗留**：限流为固定窗口（非滑动）；过期 key 行不主动清理；`rate_limits` 未按环境隔离；`tools/` 与 v3tmp 临时脚本已清理；本地 D1 含 E2E 测试数据（可重灌 seed）。

## v3 V2 记录（done）

- **改动文件（迁移 / 数据）**：新增 `migrations/0006_v3_content_ownership.sql`（diaries/resources/works 各加 `user_id` / `is_public`，回填 `user_id = 1`，6 个索引）；`seeds/seed.sql`（三块 INSERT 列加 `user_id`/`is_public`、示例行归属 user1/user2 并部分 `is_public = 1`；三块 INSERT 移到 users 之后以满足 FK）。
- **改动文件（查询层 / 类型 / 校验）**：`queries/diaries.ts`（PUBLIC_CLAUSE + getHomeDiaries/getDiaries/getDiaryBySlug 的 viewerId 与 scope/authorId + createDiary/updateDiary/deleteDiary）、`queries/resources.ts`（+getResourceById + create/update/delete）、`queries/works.ts`（viewerId + create/update/delete）、`queries/index.ts`（导出 getResourceById）、`types/content.ts`（DiarySummary/ResourceItem/WorkItem 增 user_id/published/is_public；新增 ContentScope）、`server/utils/content.ts`（parseMood/parseSubject/parseDateOnly/parseFlag/isSafeContentUrl/parseTagsArray）。
- **改动文件（API）**：删旧扁平 `server/api/diaries.get.ts`、`resources.get.ts`、`works.get.ts`；新增 `server/api/diaries/index.get.ts`、`[slug].get.ts`、`index.post.ts`、`[slug].put.ts`、`[slug].delete.ts`；`server/api/resources/index.get.ts`、`[id].get.ts`、`index.post.ts`、`[id].put.ts`、`[id].delete.ts`；`server/api/works/index.get.ts`、`[slug].get.ts`、`index.post.ts`、`[id].put.ts`、`[id].delete.ts`；`server/middleware/api-readonly.ts`（WRITE_ROUTE_TEMPLATES 增 9 条）。注意：`works/[slug].get.ts` 与 `works/[id].put/delete.ts` 同目录参数名被 Nitro 归一，GET 取 `getRouterParam('slug') ?? getRouterParam('id')`。
- **改动文件（页面 / 组件）**：`composables/useContentDraft.ts`；`components/ContentEditorDialog.vue`、`ContentStatusBadge.vue`、`ContentScopeTabs.vue`、`ContentOwnerActions.vue`；`DiaryCard.vue` / `DiaryListView.vue` / `ResourceList.vue` / `WorkCard.vue` / `WorkGrid.vue`（owner/busy props + edit/toggle/remove emits）；`pages/study-room/life/index.vue`、`life/[slug].vue`、`resources/index.vue`、`works/index.vue`、`works/[slug].vue`；`pages/index.vue`（空态 L-1）；`pages/u/[userId].vue`（三公开区块 + config）。
- **文档**：`docs/DECISIONS.md` v1.31（D-037 + 索引行）、`docs/DATABASE.md` v3.0（§1 规则 9、§3.3/3.5/3.6 三表、§13 可见性表）、本文件 v3.2。
- **验证（本地 D1 + dev 3020）**：
  - 迁移：`npx wrangler d1 migrations apply DB --local` → 「16 commands executed successfully」；`migrations list --local` 含 0006；`db:seed:local` exit 0。