# Zelm Postgraduate Room · 设计系统（DESIGN_SYSTEM）

> 阶段：v10（`BookViewer` 空书页点击与 Enter/Space 创建、跳转示例日 2027-01-01、去「我的空间 · 」前缀、弹窗/空态去引导小字、设置页 sr-only 头部、天气选择、回退规范；v9 八选头像/隐私/滚动条/弹窗高度；v2 R4 浅薄荷基线）
> 文档版本：v2.8
> 状态：定稿并已落地（v10 无新 token、无新组件；`EmptyState` description 为空不渲染 `<p>`；`ContentEditorDialog` 「天气」select；`BookViewer` 可聚焦空书页；页面标题去前缀；全站回退按 `isPrimaryNavPath`）
> 品牌说明：标题沿用 v2 旧名「研友自习室」作历史工程标识，自 v3 V1 起对外品牌为 **Zelm Postgraduate Room**。
> 排版参照：`D:/Prompt/排版参考ExamCrafts.png`（ExamCrafts 风格，浅薄荷绿）
> 相关文档：[PROJECT_BRIEF](./PROJECT_BRIEF.md) · [IA](./IA.md) · [DATABASE](./DATABASE.md) · [DECISIONS](./DECISIONS.md) · [PROGRESS](./PROGRESS.md)

## 1. 范围与硬门槛

1. **换主题只改 `assets/css/tokens.css`**：所有颜色、字体、字号、圆角、阴影、纹理、动效都必须写成 `tokens.css` 中的 `--*` 变量；`tailwind.config.ts` 只做变量→工具类的映射；组件与页面只写语义类名。任何组件内不得出现十六进制色值、`rgb(`、`hsl(`、像素字面量、`box-shadow:` 等裸值（§5.3 强制 grep）。
2. **颜色一律 RGB 三元组**：`--color-*: R G B;`，Tailwind 颜色写成 `rgb(var(--color-x) / <alpha-value>)`，支持透明度修饰（如 `bg-accent/10`）。
3. **断点只有 4 档**：`sm 640px / md 768px / lg 1024px / xl 1280px`（不新增第 5 档）。字号桌面档由 `tokens.css` 的 `@media (min-width:1024px)` 接管，不用断点前缀改字号。
4. **对比度复验必做**：每次改 token 后按 §3 的方法重新计算并更新表格；文本 ≥ 4.5:1，非文本（边框、图标、控件）≥ 3:1；大字号（≥ 24px 或 18.66px 粗体）≥ 3:1。
5. **不引 Web Font**：沿用系统字体栈（`--font-serif` / `--font-sans` / `--font-serif-latin` / `--font-mono`）；字标靠字重与字距塑造，不靠下载字体。
6. **零新增依赖**：只用 Tailwind 3.4 + `tokens.css`；不引入 CSS-in-JS、图标库、动画库；图标用内联 SVG（`BaseIcon`）或 emoji。
7. **可访问性**：焦点环 `focus-visible:shadow-focus`；触摸目标 ≥ 44px（`--size-touch`）；动效尊重 `prefers-reduced-motion: reduce`（过渡时长归零 / 关闭装饰动画）；装饰层 `aria-hidden`。

## 2. Token 定值表（v2 浅薄荷 / ExamCrafts）

### 2.1 颜色（RGB 三元组 + hex）

| Token | RGB | Hex | 角色 |
| --- | --- | --- | --- |
| `--color-paper` | `244 250 247` | `#F4FAF7` | 页面底色（浅薄荷白） |
| `--color-surface` | `255 255 255` | `#FFFFFF` | 卡片 / 浮层 / 输入框底 |
| `--color-surface-muted` | `232 245 239` | `#E8F5EF` | 次级底 / 标签 / 输入框底 |
| `--color-accent-soft` | `223 245 233` | `#DFF5E9` | 主色浅底 / 选中态 / 气泡（自己） |
| `--color-ink` | `31 34 51` | `#1F2233` | 主文字（深炭蓝） |
| `--color-ink-soft` | `74 85 99` | `#4A5563` | 次级文字 |
| `--color-ink-faint` | `94 106 118` | `#5E6A76` | 辅助 / 占位 / 元信息（仍须 ≥4.5） |
| `--color-accent` | `11 122 74` | `#0B7A4A` | 主色（mint 深绿，按钮 / 链接 / 焦点） |
| `--color-accent-hover` | `8 96 58` | `#08603A` | 主色悬停 |
| `--color-border` | `214 230 222` | `#D6E6DE` | 常规边框 / 分隔线 |
| `--color-border-strong` | `95 122 109` | `#5F7A6D` | 强调边框 / 表单边 / 图标（非文本 ≥3） |
| `--color-danger` | `184 58 46` | `#B83A2E` | 错误 / 危险 |
| `--color-coral` | `194 82 52` | `#C25234` | 珊瑚点缀（心形 / 提醒）；文本用 `--color-coral-text` `168 67 42` / `#A8432A` |
| `--color-skeleton` | `230 239 234` | `#E6EFEA` | 骨架块 |

派生装饰色（仅在 `tokens.css` 内引用，不新增 Tailwind 颜色）：
- `--mesh-1: rgb(223 245 233)`（`#DFF5E9`）、`--mesh-2: rgb(201 234 219)`（`#C9EADB`）、`--mesh-3: rgb(168 220 196)`（`#A8DCC4`）、`--mesh-4: rgb(255 255 255)`。
- `--dot-color: rgb(15 157 88 / 0.10)`（点阵纹理点色，主色系低透明）。
- `--gradient-wordmark: linear-gradient(135deg, rgb(11 122 74), rgb(15 157 88))`（字标渐变）。
- `--gradient-heart: linear-gradient(135deg, rgb(242 140 107), rgb(194 82 52))`（渐变心形）。
- `--color-online: rgb(15 157 88)`（在线状态点，非文本用途）。

### 2.2 字体族（不变）

| Token | 值 | 用途 |
| --- | --- | --- |
| `--font-serif` | `"Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", Georgia, "Times New Roman", serif` | 标题 / 品牌字标（保留 v1 衬线标题路线；圆润字标用 `font-sans font-bold` 或 `font-serif font-bold` 由 R3 定，二选一不过渡） |
| `--font-sans` | `"Inter", "Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, "Segoe UI", sans-serif` | 正文 / 按钮 / 导航 / 表单（v2 社区界面以 sans 为主） |
| `--font-serif-latin` | `"Inter", "Noto Serif SC", "Songti SC", Georgia, "Times New Roman", serif` | 混排拉丁 |
| `--font-mono` | `ui-monospace, "JetBrains Mono", "SFMono-Regular", Consolas, "Liberation Mono", monospace` | 数字 / 时间 / 代码 |

- 字重：`normal 400 / medium 500 / semibold 600 / bold 700`。
- 字标（wordmark）用 `font-bold tracking-tight`，桌面显示字号 `text-display`（48px）；不引 Web Font。

### 2.3 字号与行高（成对绑定，移动 / 桌面两档）

| Token | 移动 | 行高 | 桌面（≥1024） | 行高 |
| --- | --- | --- | --- | --- |
| `--text-display` / `--leading-display` | 2.25rem (36) | 1.15 | 3rem (48) | 1.15 |
| `--text-h1` / `--leading-h1` | 1.75rem (28) | 1.2 | 2.25rem (36) | 1.2 |
| `--text-h2` / `--leading-h2` | 1.375rem (22) | 1.3 | 1.625rem (26) | 1.3 |
| `--text-h3` / `--leading-h3` | 1.125rem (18) | 1.35 | 1.25rem (20) | 1.35 |
| `--text-body` / `--leading-body` | 1rem (16) | 1.75 | 1.0625rem (17) | 1.75 |
| `--text-small` / `--leading-small` | 0.875rem (14) | 1.6 | 0.875rem | 1.6 |
| `--text-caption` / `--leading-caption` | 0.75rem (12) | 1.5 | 0.75rem | 1.5 |

- 首页 Hero 主标题可使用 display 档（48px）+ `font-bold`；不允许第 8 档字号。
- 字标内的渐变心形是装饰（`aria-hidden`），不占可读文本。

### 2.4 圆角

| Token | 值 | 用途 |
| --- | --- | --- |
| `--radius-sm` | 8px | 标签 / 小按钮 / 输入框内元素 |
| `--radius-md` | 12px | 输入框 / 小卡片 / 图标方块 |
| `--radius-lg` | 20px | 卡片 / 内容面 |
| `--radius-xl` | 28px | Hero 卡 / 大面（新增） |
| `--radius-pill` | 9999px | 胶囊导航 / 按钮 / 在线胶囊 / 头像（圆形用 `rounded-pill aspect-square`） |

- 圆润是 v2 的基调：卡片默认 `rounded-lg`，导航项与 CTA 用 `rounded-pill`，图标方块用 `rounded-md`。
- Tailwind `borderRadius` 需新增 `xl: var(--radius-xl)`；其余键名不变（`sm/md/lg/pill`）。

### 2.5 间距（4px 基准，不变）

`--space-1..20`：4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64 / 80。只用这 11 档，Tailwind `spacing` 整体替换。

### 2.6 尺寸

| Token | 值 | 用途 |
| --- | --- | --- |
| `--container-content` | 1120px | 主内容最大宽 |
| `--container-wide` | 1200px | 公共空间两栏 / 聊天两栏最大宽（新增） |
| `--measure-prose` | 68ch | 正文阅读宽 |
| `--size-touch` | 44px | 最小触摸目标 |
| `--size-empty-art` | 112px | 空态装饰占位 |
| `--avatar-sm` | 32px | 头像小（列表 / 聊天） |
| `--avatar-md` | 44px | 头像中（卡片 / 导航） |
| `--avatar-lg` | 72px | 头像大（个人主页） |
| `--size-nav-pill` | 52px | 顶部胶囊导航高度（桌面），移动 48px |
| `--size-icon-tile` | 56px | 首页功能图标方块 |
| `--size-online-pill` | 32px | 在线人数胶囊高度 |

### 2.7 阴影

| Token | 值 | 用途 |
| --- | --- | --- |
| `--shadow-sm` | `0 1px 2px rgb(15 70 45 / 0.06)` | 卡片静置 |
| `--shadow-md` | `0 4px 14px rgb(15 70 45 / 0.08)` | 卡片悬停 / 浮层 |
| `--shadow-lg` | `0 12px 32px rgb(15 70 45 / 0.12)` | 弹层 / 抽屉 |
| `--shadow-pill` | `0 8px 24px rgb(15 70 45 / 0.10)` | 悬浮胶囊导航（新增） |
| `--shadow-focus` | `0 0 0 2px rgb(var(--color-paper)), 0 0 0 4px rgb(var(--color-accent))` | 键盘焦点环 |

- Tailwind `boxShadow` 需新增 `pill: var(--shadow-pill)`；`focus` 保留。

### 2.8 Mesh 渐变与点阵纹理（v2 新增，替代 v1 的纸纹理）

| Token | 值 | 说明 |
| --- | --- | --- |
| `--mesh-base` | `rgb(247 248 245)` | 背景底（接近 ExamCrafts `#F7F8F5`） |
| `--mesh-blob-1` | `radial-gradient(60% 50% at 12% 8%, rgb(223 245 233 / 0.95), transparent 70%)` | 左上薄荷雾 |
| `--mesh-blob-2` | `radial-gradient(55% 45% at 88% 0%, rgb(201 234 219 / 0.9), transparent 70%)` | 右上薄荷雾 |
| `--mesh-blob-3` | `radial-gradient(45% 40% at 70% 85%, rgb(168 220 196 / 0.45), transparent 70%)` | 右下浅雾 |
| `--bg-mesh` | 上述三层 + `--mesh-base` 组合 | 首页 Hero 与认证页背景 |
| `--pattern-dots` | `radial-gradient(var(--dot-color) 1px, transparent 1px)` + `background-size: 20px 20px` | 点阵纹理，叠在 mesh 上，低不透明度 |
| `--pattern-dots-size` | 20px | 点阵间距 |

- 使用范围：`body` 顶层铺一层 `--mesh-base`；Hero、认证页卡片外、空态背景使用 `--bg-mesh` + `--pattern-dots`（`aria-hidden` 装饰层，`pointer-events-none`）。具体 CSS 类名沿用 v1 的 body 规则（段中定义在 `tokens.css`，由 `app.vue` 的全局样式引入），R3 落实实现。
- 点阵与 mesh 仅视觉装饰，不承载信息；`prefers-reduced-motion` 下无动画（本纹理是静态的，不需要降级）。

### 2.9 卡片 / 头像 / 徽章规范（v2）

- **卡片**：`bg-surface border border-border rounded-lg shadow-sm`；悬停可 `hover:shadow-md`；不嵌套多层阴影。
- **玻璃拟态胶囊**（导航/在线胶囊）：`bg-surface/75 backdrop-blur border border-border rounded-pill shadow-pill`。
- **头像**：`rounded-pill aspect-square`，尺寸 token 上表；无图时显示昵称首字（`bg-accent-soft text-accent font-semibold`），不生成图片。
- **气泡**：自己 `bg-accent-soft text-ink rounded-lg`；对方 `bg-surface border border-border rounded-lg`；时间用 `text-caption text-ink-faint tabular`。
- **标签**：`bg-surface-muted text-ink-soft text-caption rounded-sm px-2 py-1`。
- **按钮**：主 `bg-accent text-surface rounded-pill`（hover `bg-accent-hover`）；次 `bg-surface border border-border-strong text-ink rounded-pill`；幽灵 `text-accent`；危险 `bg-danger text-surface`；禁用 `opacity-60 cursor-not-allowed`。

### 2.10 3D 翻页彩蛋（沿用 v1，只允许 `components/Book*` 消费）

`--book-perspective: 1400px`、`--book-page-rotate: 0deg`、`--book-duration: 560ms`、`--book-ease: cubic-bezier(0.25, 0.1, 0.25, 1)`、`--book-page-bg: rgb(var(--color-surface))`、`--book-cover-bg: rgb(var(--color-surface-muted))`、`--book-page-border: rgb(var(--color-border))`、`--book-thickness: 6px`、`--book-shadow`（v4 增强：`0 10px 26px` + `0 2px 6px` 双层）、`--book-ink/ink-soft/ink-faint`、`--book-dot-bg: rgb(var(--color-border-strong))`、`--book-dot-active: rgb(var(--color-accent))`。

**v4 新增 token（迁移 0009 同期）**：`--book-paper-tint`（纸页暖调叠色）、`--book-gutter-shadow`（书脊/书沟阴影）、`--book-rule-line`（纸页横线色）。

- 3D 条件不变：仅桌面精细指针 + 非 reduce + 支持 3D transform 时启用，否则降级列表（SSR 先降级，`onMounted` 升级）。
- **v4 摊开双页**：`BookViewer` 默认一屏两页（`leftIndex = 2 * spread`、`rightIndex = 2 * spread + 1`，`spreadCount = ceil(count / 2)`），左右 `.book-leaf--left` / `.book-leaf--right` 各放一个 `BookPage`，空位 `.book-blank`，中缝 `.book-spine` 叠 `--book-gutter-shadow`，纸页底 `repeating-linear-gradient` 横线（`--book-rule-line`） + `--book-paper-tint` 叠色；作者操作按钮（编辑 / 公开|设为私有 / 删除）直接渲染在书页顶部 `.book-page-action`，正文整体为指向详情的 `NuxtLink replace`；控制条为「上一页 / 第 X / N 页 · 标题 / 下一页」+ 页码点。降级分支（`.book-fallback`）逐页渲染 `BookPage` 列表。
- 内联 `style`：v4 重写后 `BookViewer.vue` 已无内联 style（翻页由 `.book-spread--turning` 类驱动），§5.3 grep 现役 0 命中；白名单条目保留为历史说明。

### 2.11 动效（v2 轻量）

| Token | 值 | 用途 |
| --- | --- | --- |
| `--motion-fast` | `150ms` | hover / 焦点 / 按钮 |
| `--motion-base` | `240ms` | 胶囊菜单 / 折叠 |
| `--motion-ease` | `cubic-bezier(0.25, 0.1, 0.25, 1)` | 统一缓动 |

- 只做 opacity / transform / color / shadow；不做位移动画；不做自动轮播；`transition-*` 在 `motion-reduce:transition-none` 下关闭。
- 首页 Hero 入场只用一次淡入（≤ 300ms），不做视差滚动。

## 3. 对比度复验（实测）

### 3.1 计算方法与口径

- WCAG 2.1 相对亮度公式：sRGB 通道线性化后 `L = 0.2126R + 0.7152G + 0.0722B`，对比度 `(L1+0.05)/(L2+0.05)`。
- 用浏览器 `getComputedStyle(document.documentElement).getPropertyValue('--color-*')` 读实际值计算，脚本记录在验收段。
- 本表为 v2 R3 落地后的复测值：Chromium 无头读取 `getComputedStyle(document.documentElement)` 的 `--color-*` 实际值，按 WCAG 2.1 公式计算（与 R1 定稿计算值逐项一致，差异 ≤ 0.01）。

### 3.2 三项硬指标

| 组合 | 对比度 | 结果 |
| --- | --- | --- |
| ink / paper | 14.88 | 通过（≥4.5） |
| ink-soft / paper | 7.17 | 通过 |
| accent / paper | 5.10 | 通过（链接 / 主色文字） |
| surface / accent（主按钮文字） | 5.39 | 通过 |
| border-strong / paper（非文本） | 4.42 | 通过（≥3） |
| accent / surface-muted（选中态） | 4.81 | 通过 |

### 3.3 其余组合实测

| 组合 | 对比度 | 组合 | 对比度 |
| --- | --- | --- | --- |
| ink / surface | 15.73 | ink / surface-muted | 14.04 |
| ink-soft / surface | 7.58 | ink-soft / surface-muted | 6.76 |
| ink-faint / paper | 5.23 | ink-faint / surface-muted | 4.93 |
| ink-faint / accent-soft | 4.84 | accent / accent-soft | 4.72 |
| accent / surface | 5.39 | accent-hover / surface | 7.65 |
| coral-text / paper | 5.67 | danger / paper | 5.39 |
| surface / danger（危险按钮文字） | 5.70 | surface / coral | 4.62 |
| ink / accent-soft | 13.77 | ink-soft / accent-soft | 6.63 |
| ink / skeleton | 13.41 | border-strong / surface | 4.68 |
| border-strong / accent-soft | 4.09 | border-strong / skeleton | 3.99 |

（R3 复测全部达标：文本组合 ≥ 4.5，非文本边框/图标 ≥ 3。未单列但已核对的组合：ink-soft / surface 7.58、ink-faint / surface 5.53、surface / accent-hover 7.65、accent / paper 5.10、ink / paper 14.88。）

### 3.4 v1→v2 调色记录

- accent 由 v1 的暖棕 `#93502E` 改为薄荷深绿 `#0B7A4A`；ink 由暖黑 `#26201B` 改为深炭蓝 `#1F2233`；paper 由米色 `#F8F4EC` 改为浅薄荷白 `#F4FAF7`。
- 新增 `--color-coral`（纯装饰/强调，不用于正文文本；文本用 `--color-coral-text` ≥4.5）。
- `border-strong` 取 `#5F7A6D` 保证非文本 ≥3 且表单边清晰。
- 保留 `--color-danger` 语义（`#B83A2E`），与珊瑚红区分。

## 4. 排版节奏

### 4.1 行宽与对齐

- 正文（日记/帖子/评论/树洞）`max-w-prose`（68ch），左对齐；标题左对齐（Hero 标题居中）。
- 元信息（时间/数字）`tabular`，与正文同基线。

### 4.2 标题层级

- 每个页面唯一 h1（错误/空/骨架态用 sr-only h1 兜底）；页面内区块 h2、卡片标题 h3；不跳级。
- 首页 Hero 主标题用 h1（display 档），其余区块 h2；公共空间帖子卡标题 h3。

### 4.3 间距节奏

- 区块之间 `space-y-12`（移动）/`lg:space-y-16`；卡片内 `p-4`/`p-6`；列表项间距 `space-y-3`。
- 卡片标题与正文 `space-y-2`；按钮组 `gap-3`。

## 5. 组件命名规范（沿用 v1，v2 增补）

### 5.1 前缀

| 类别 | 前缀 | v2 示例 |
| --- | --- | --- |
| 布局壳 | `App*` | `AppHeader`（胶囊导航）、`AppFooter`、`AppNavItem`、`AppUserMenu`（头像下拉）、`AppMobileNav` |
| 基础原语 | `Base*` | `BaseButton`（新增 variant 默认 pill，props 不变）、`BaseCard`、`BaseLink`、`BaseTag`、`BaseHeading`、`BaseProse`、`BaseContainer`、`BaseIcon`、`BaseAvatar`（新增）、`BaseBadge`（新增，数字角标） |
| 状态反馈 | `EmptyState` / `ErrorState` / `Skeleton*` | 沿用 + `SkeletonPostList`、`SkeletonPostDetail`、`SkeletonFriends`、`SkeletonChat`、`SkeletonNotification`、`SkeletonProfile`、`SkeletonAdminTable` |
| 业务区 | 领域前缀 | 既有 `Diary*`/`Checkin*`/`Resource*`/`Work*`/`Home*`/`LatestDiaries`；新增 `PostCard`/`PostList`/`PostDetail`/`PostComposer`/`CommentList`/`FriendCard`/`FriendRequestCard`/`ChatSidebar`/`ChatWindow`/`MessageBubble`/`NotificationList`/`ProfileHeader`/`ProfileStats`/`BadgeGrid`/`CapsuleCard`/`TreeHoleCard`/`AnnouncementCard`/`OnlinePill`/`FeatureIconRow`/`ComingSoonStrip` |
| 3D 彩蛋 | `Book*` | `BookViewer`、`BookPage`（不变） |
| 路由页 | 小写 kebab 目录 | 见 IA.md §2.2 |

- 组件不接收原始色值/像素值 props；`BaseButton` 的 variant 扩展为 `primary`（默认 pill）/`secondary`（描边胶囊）/`ghost`/`danger` 四种，旧调用点兼容。
- 旧版预留槽位提示组件不在 v2 组件清单内，R3 同步删除（见 DECISIONS D-025）。
- 原 `HomeEntryGrid` 已删除；R4 的 `HomeFeatureStrip` / `HomeOnlinePill` / `LatestDiaries` 均已在 v4 删除（组件文件移除）；`HomeHero` 现为「倒计时胶囊 + `HomeWordmark` + 定位副标题 + 随机 slogan + 双 CTA（v6：已登录 → 生活记录，未登录 → 打开登录弹窗并回到生活记录）」；首页不再拉取公告与日记；v5 再删 `HomeComingSoon`（首页单屏），登录 / 注册改为 `AuthDialog` 弹窗，生活记录页直接渲染 `BookViewer`（`createLabel` 点书新建，v6 文案「登录后写日记」/「点书页写日记」）；v6 头部删「更多」下拉、全屏按钮与浅薄荷主题切换，右侧只留 `AppUserMenu` + `AppMobileNav`；新增 `AttachmentDropzone`（正文/头像上传拖放区）与 `ContentAttachments`（图片缩略图 / 其他文件下载链接）。

### 5.2 类名写法（强制）

1. 只用语义类名：颜色 `bg-paper|surface|surface-muted|accent-soft|accent|accent-hover|skeleton|danger|coral`、`text-ink|ink-soft|ink-faint|accent|accent-hover|danger|coral-text|surface`、`border-border|border-strong`；字号 `text-display|h1|h2|h3|body|small|caption`；圆角 `rounded-sm|md|lg|xl|pill`；阴影 `shadow-sm|md|lg|pill|focus`。
2. 禁止任意值工具类（`bg-[#…]`、`p-[13px]`、`rounded-[7px]`、`shadow-[…]`、`min-[…]`）与 `!` 重要修饰符；禁止 `style=` 内联（`Book*` 角度变量白名单除外）。
3. 禁止裸值：十六进制、`rgb(`、`hsl(`、像素字面量、`box-shadow:`；`<style scoped>` 只允许 `var(--token)` 与布局几何。
4. 玻璃拟态通过 tokens 定义的 `.glass-pill` / 语义组合类实现（R3 在 `tokens.css` 定义）；页面不写 `backdrop-blur` 裸组合以外的自定义类名。
5. 当前导航用 `aria-current="page"` 作唯一判定；不写任意 `aria-[current=…]` 变体。
6. 响应式只用 `sm:`/`md:`/`lg:`/`xl:`；字号由 tokens 媒体查询接管。
7. 可访问性：`focus-visible:shadow-focus`、触摸 ≥44px、`motion-reduce:transition-none`、装饰 `aria-hidden`。

### 5.3 强制检查（grep 必须 0）

在 `pages/`、`layouts/`、`components/`（`Book*` 仅豁免内联 `style`）下 grep（R4 实测范围含 `Home*` 与 `pages/index.vue`）：
- `#[0-9a-fA-F]{3,8}\b`
- `rgb(`、`rgba(`、`hsl(`
- `\[[0-9.]+(px|rem|em|%)\]`
- `\[(#[0-9a-fA-F]{3,8}|rgb|hsl)`
- `box-shadow:`
- `style="`（仅 `Book*` 白名单）

## 6. 栅格与断点

### 6.1 断点
- `(默认)` 0 / `sm` 640 / `md` 768 / `lg` 1024（桌面字号档） / `xl` 1280；不新增第 5 档。

### 6.2 栅格与容器

| 范围 | 列数 | gutter | 页边距 | 内容区 |
| --- | --- | --- | --- | --- |
| <768 | 4 | 16px | 24px | 全宽 |
| 768–1023 | 8 | 24px | 32px | 全宽 |
| 1024–1279 | 12 | 24px | 48px | 最大 1120px 居中 |
| ≥1280 | 12 | 32px | 48px | 最大 1120px 居中 |

- 容器 `mx-auto w-full max-w-content px-6 md:px-8 lg:px-12`。

### 6.3 v2 页面布局约定

- **首页（v4 一屏化）**：Hero 居中单栏（body 层 mesh + 点阵背景），只有「倒计时胶囊（距考研 N 天，东八区日历日）→ 超大圆润字标（纯文字，无 emoji）→ 定位副标题 → 随机 slogan → 双 CTA（立即体验 / 逛逛公共空间）」，**无**公告条、无功能图标行、无在线人数胶囊、无最新日记；v5 删第二屏「敬请期待」，`.home-track` / `.home-panel` 与切换状态机一并删除，`.home-deck { width: 100% }` 仅作单屏容器（桌面左右箭头 + 圆点、移动触摸滑动、键盘 ←/→、reduce 关过渡），屏 2 `HomeComingSoon` 仅保留「敬请期待」+ 返回按钮（去 ✨ 宣传文案与假提醒按钮）；`layouts/default.vue` 在 `/` 收紧 main 上下留白（`py-2 lg:py-3`），页脚 `AppFooter` 极简为一行 © 版权（无 `footer.note`、无上留白）。五档视口（375×667 / 768×1024 / 1024×768 / 1280×800 / 1440×900）实测零纵向滚动。
- **公共空间（v6）**：单栏列表；顶部 4 个 tab（最新 / 最热 / 公开内容 / 我的），最新 / 最热两档排序（站长置顶帖优先），每页 10 条、真页码分页（上一页 / 页码 / 下一页 + 「第 N / M 页 · 共 K 条」）；「公开内容」tab 调 `/api/public-feed` 按 kind 渲染 `DiaryCard` / `WorkCard` / `ResourceList`；「我的」未登录显示登录提示；公告卡不再渲染。
- **帖子详情**：正文单栏（`max-w-prose`）+ 右侧作者卡（lg 显示）；评论单列。
- **通知 / 勋章**：单栏列表，lg 两列卡片（勋章卡 2 列）；时光胶囊 / 情绪树洞 v5 已下线。
- **聊天**：桌面 `lg:grid-cols-[320px_minmax(0,1fr)]`；<lg 单栏切换（列表 → 会话）。
- **弹窗（v9）**：`AuthDialog` 与 `ContentEditorDialog` 在视口内垂直水平居中（`fixed inset-0 flex items-center justify-center`），本体限高 `max-h-[calc(100vh-4rem)] overflow-y-auto`（v9）；`ContentEditorDialog` 含正文附件区（`AttachmentDropzone` + 已上传列表）。
- **管理后台**：左侧导航 lg 固定（240px），<lg 顶部横向滚动 tab；表格容器 `overflow-x-auto`（同打卡表做法）。
- **个人主页**：头部卡 + 统计条 4 列（移动 2×2）+ tabs 横滚。

## 7. 组件清单（v2 定稿，只列不实现）

### 7.1 既有组件（保留 / 换皮）

`AppHeader`（改胶囊）、`AppNavItem`、`AppFooter`、`BaseContainer`、`BaseSection`、`BaseProse`、`BaseButton`（加 variant）、`BaseLink`、`BaseCard`（圆角 lg）、`BaseTag`、`BaseHeading`、`BaseDivider`、`BaseIcon`、`EmptyState`、`ErrorState`、`SkeletonBlock`、`SkeletonDiaryList`、`SkeletonCheckinBoard`、`SkeletonResourceList`、`SkeletonWorkGrid`、`SkeletonDiaryDetail`、`SkeletonWorkDetail`、`DiaryMeta`、`DiaryCard`、`DiaryListView`、`DiaryDetail`、`CheckinBoard`、`CheckinOverview`、`CheckinDuration`、`SubjectFilter`、`ResourceList`、`WorkCard`、`WorkGrid`、`WorkDetail`、`HomeHero`（改）、`LatestDiaries`、`BookViewer`、`BookPage`、旧版预留槽位提示组件（R3 删除，见 D-025）。

### 7.2 v2 新增组件（R3–R9 按阶段落地）

| 组件 | 类别 | 职责 | 落地阶段 |
| --- | --- | --- | --- |
| `AppUserMenu` | 布局壳 | 头像胶囊 + 下拉（我的主页/通知/设置/管理后台/退出），Esc 关、焦点归还 | R3 |
| `AppMobileNav` | 布局壳 | 移动端抽屉/下拉导航 | R3 |
| `BaseAvatar` | 原语 | 头像（图/首字占位，尺寸 sm/md/lg） | R3 |
| `BaseBadge` | 原语 | 数字角标（未读数） | R3 |
| ~~`HomeFeatureStrip`~~ | 首页 | 6 图标功能行 — **v4 已删除**（`HomeFeatureStrip.vue` 移除） | R4 → v4 删除 |
| ~~`HomeOnlinePill`~~ | 首页 | 在线人数胶囊 — **v4 已删除**（`HomeOnlinePill.vue` 移除） | R4 → v4 删除 |
| ~~`HomeComingSoon`~~ | 首页 | 敬请期待占位 — **v5 已删除**（首页单屏，组件文件移除） | R4 → v4 精简 → v5 删除 |
| `HomeWordmark` | 首页 | 字标 h1（v3 V1 起纯文字 `Zelm Postgraduate Room`，去 💖） | R4 |
| ~~`LatestDiaries`~~ | 首页 | 最新日记列表 — **v4 已删除**（`LatestDiaries.vue` 移除，首页不再读 diaries） | R4 → v4 删除 |
| ~~`ContentScopeTabs`~~ | 三列表页 | 我的空间/公开广场切换 — **v4 已删除**（列表页只留我的空间，公开内容进公共空间 tab） | v3 V2 → v4 删除 |
| `EmptyState` | 状态 | v10 description 为空时只渲染标题、不渲染 `<p>` | v10 |
| `BookPage` | 书本 | v4 重写：单页内容 + 作者操作按钮 + 整页链接 | v4 |
| `BookViewer` | 书本 | v4 重写：默认摊开双页（左右 leaf + 书脊 + 页码点 + 控制条），降级分支 `.book-fallback`；v10 空书页点击/Enter/Space → `create`，跳转示例日 2027-01-01 | v4 → v10 |
| `PublicFeed`（`queries/publicFeed.ts`） | 公共空间 | `/api/public-feed` 聚合三表公开内容 | v4 |
| `PostCard` / `PostList` | 公共空间 | 帖子卡与列表 | R6 |
| `PostComposer` | 公共空间 | 发帖表单 | R6 |
| `PostDetail` / `CommentList` | 公共空间 | 详情与评论 | R6 |
| `FriendCard` / `FriendRequestCard` | 好友 | 好友/申请/推荐卡 | R7 |
| `ChatSidebar` / `ChatWindow` / `MessageBubble` | 聊天 | 两栏私信 | R7 |
| `NotificationList` | 通知 | 通知列表与筛选 | R7 |
| `ProfileHeader` / `ProfileStats` / `ProfileTabs` | 我的 | 个人主页 | R8 |
| `BadgeGrid` | 勋章 | 勋章墙 | R8 |
| ~~`CapsuleCard`~~ / ~~`TreeHoleCard`~~ / ~~`DiaryListView`~~ | — | **v5 已删除**（时光胶囊 / 情绪树洞下线；生活记录页直接是书） | R8 → v5 删除 |
| ~~`CheckinBoard`~~ / ~~`CheckinOverview`~~ / ~~`CheckinDuration`~~ / ~~`SkeletonCheckinBoard`~~ | — | **v5 已删除**（每日打卡下线） | — → v5 删除 |
| `AuthDialog` | 全局 | v5：全站登录 / 注册弹窗（Teleport body、role=dialog aria-modal、登录/注册 tablist、Esc 关闭、焦点循环、`openAuthDialog`）；`pages/login.vue` / `register.vue` 已删；v6 居中 `items-center` | v5 → v6 |
| `AttachmentDropzone` | 附件 | v6：拖放区 + 选文件 + 进度条 + 已上传列表（图片缩略图 / 文件图标 / 移除），负责压缩与 `POST /api/attachments` | v6 |
| `ContentAttachments` | 附件 | v6：图片按缩略图展示，其他格式给带 download 的下载链接 | v6 |
| `PostTabBar` | 公共空间 | v5：四 tab（v6：最新 / 最热 / 公开内容 / 我的）`role=tablist` | v5 → v6 |
| `AvatarPicker` | 原语 | v9：八宫格预设头像单选（`/images/avatars/avatar-1..8.svg`），role=radiogroup + aria-checked，`v-model` | v9 |
| `ConversationItem` | 聊天 | v9：好友若未建会话合成虚拟项（「还没有消息，打个招呼吧」），头像包 `AppSmartLink`；好友即会话 | v9 |
| `AnnouncementCard` | 公共 | 公告卡 | R6 |
| `AdminLayout*` / `AdminTable` | 管理 | 后台导航与表格 | R9 |
| `SkeletonPostList` / `SkeletonPostDetail` / `SkeletonFriends` / `SkeletonChat` / `SkeletonNotification` / `SkeletonProfile` / `SkeletonAdminTable` | 状态 | 新骨架 | R6–R9 |

### 7.3 props 约定（不变）

- 纯展示组件不含取数；取数只在页面 `useAsyncData` 与 `queries/`。
- `BaseButton` 扩展 variant 但保持向后兼容（`variant?: 'primary'|'secondary'|'ghost'|'danger'`，默认 `primary`）；旧 `size` 语义不变。
- 状态组件接收 `title`、`description`、可选 `action`；文案来自 IA.md §5。

## 8. `tokens.css` / `tailwind.config.ts` 映射规格（R3 照抄）

### 8.1 `assets/css/tokens.css`（R3 全量替换颜色/纹理/圆角/阴影块）

结构保持 v1：`:root` 依次为颜色 → 字体 → 字号+行高 → 圆角 → 间距 → 尺寸 → 阴影 → 纹理/mesh → 3D 书 → 动效；末尾 `@media (min-width:1024px)` 覆盖桌面字号。新增块：
- 颜色块按 §2.1（含 `--color-coral`、`--color-coral-text`、`--color-online`）。
- mesh 与点阵按 §2.8；新增 `body` 背景层 `--mesh-base` + 伪元素点阵（`pointer-events:none`）。
- 圆角新增 `--radius-xl`，阴影新增 `--shadow-pill`，尺寸新增 `--container-wide`/`--avatar-*`/`--size-nav-pill`/`--size-icon-tile`/`--size-online-pill`。
- 定义 `.glass-pill`（`background: rgb(var(--color-surface) / 0.75); backdrop-filter: blur(12px); border: 1px solid rgb(var(--color-border)); border-radius: var(--radius-pill); box-shadow: var(--shadow-pill)`）与 `.mesh-bg` / `.dot-pattern` 两个基础类。
- 保留 §5.3 grep 的硬门槛：以上全部在 `tokens.css` 内完成。

### 8.2 `tailwind.config.ts`（R3 变更点）

- `screens` 不变（640/768/1024/1280）。
- `colors` 增加：`coral`、`coral-text`、`online`；其余键名不变、值换成新 RGB 三元组引用。
- `borderRadius` 增加 `xl: 'var(--radius-xl)'`。
- `boxShadow` 增加 `pill: 'var(--shadow-pill)'`。
- `maxWidth` 增加 `wide: 'var(--container-wide)'`。
- `fontSize`、`fontFamily`、`fontWeight`、`spacing` 不变。

### 8.3 R3 落地顺序

1. 改 `tokens.css`（颜色/mesh/圆角/阴影/尺寸/`.glass-pill`/`.mesh-bg`/`.dot-pattern`）。
2. 改 `tailwind.config.ts` 新增键（不删旧键）。
3. 浏览器计算对比度复验，更新本文 §3 数值。
4. 跑 §5.3 grep，命中 0。
5. 首页/内容站截图目检（五档 375/768/1024/1280/1440）。

## 9. 文档索引与版本

| 文档 | 当前版本 | 状态 |
| --- | --- | --- |
| `docs/PROJECT_BRIEF.md` | v3.8 | v10 更新 |
| `docs/IA.md` | v4.0 | 阶段 1–10 信息架构 |
| `docs/DATABASE.md` | v3.12 | 阶段 10 同步（29 表，六张遗留表标注） |
| `docs/DESIGN_SYSTEM.md` | v2.8 | 本文件（v10 同步） |
| `docs/DECISIONS.md` | v1.42 | 追加 D-048 |
| `docs/PROGRESS.md` | v4.3 | v10 已上线 |
| `docs/HANDOFF.md` | v3.9 | v10 已上线版 + 阶段 1–10 加固说明 |
| `docs/ACCEPTANCE.md` | v3.9 | v10 验收 + 阶段 1–10 本地验收 |
| `docs/VISUAL.md` | v1.0 | 历史，被本文取代 |
| `docs/SECRETS.md` | v2.0 | 密钥清单（含 v10 部署摘要与阶段加固口径） |
| `README.md` | v3.9 | 阶段 1–10 加固说明 |