# Zelm Postgraduate Study Room · 视觉方向

> 阶段：4（视觉方向）
> 文档版本：v1.0
> 状态：方向定稿（本轮只出文档，不写 CSS、不做 UI、不生成图片；阶段 5 设计系统据此细化 token 数值与 `tokens.css` / `tailwind.config` 映射，阶段 8 组件库据此选样式）
> 相关文档：[docs/PROJECT_BRIEF.md](./PROJECT_BRIEF.md) · [docs/DECISIONS.md](./DECISIONS.md) · [docs/IA.md](./IA.md) · [docs/PROGRESS.md](./PROGRESS.md)
> 文件名说明：阶段路线图原写 `docs/VISUAL_DIRECTION.md`，按本轮指令改用 `docs/VISUAL.md`（记入 D-010），不再另建文件。

## 1. 视觉定位（已定，不得推翻）

**一句话**：一张摊开的、有点暖的米白纸——干净、留白多、字清楚、有一点点书卷气，但不像论文期刊那样冷。

| 关键词 | 落成的可判断项（验收时逐条对照） |
| --- | --- |
| 平铺纸感 | 全站（除生活记录日记区彩蛋外）无 3D 变换、无透视、无倾斜卡片；块与块靠留白和 1px 细线分隔，不靠重投影 |
| 清爽 | 单屏可见的边框/分隔线 ≤ 2 层嵌套；阴影只出现在可交互或浮层元素上；图片不超过 1 个大块/屏 |
| 留白 | 内容区左右最小内边距 24px（移动）/ 48px（桌面）；相邻区块垂直间距 ≥ 32px；正文行宽上限 68ch |
| 低饱和 | 所有颜色饱和度（HSL 的 S）≤ 35%；强调色只在链接、当前状态、主按钮上出现，面积不超过单屏 5% |
| 学术但不高冷 | 标题用衬线字体；正文用无衬线；颜色偏暖（色相 30–50°）不偏蓝灰；不用纯黑（#000）与纯白（#fff） |
| 3D 翻页局部彩蛋 | 只出现在生活记录列表页的日记区（`ROUTES.life`）；其他页面、其他区块不得出现 3D 变换；默认列表视图始终可用 |

**反例（写了即算偏离）**：冷灰蓝底色、纯黑正文、玻璃拟态、霓虹强调色、全站 Hero 动效、毛玻璃卡片、通篇大阴影。全站任一处出现「纸张纹理以外的图片底」也要复核。

## 2. 色彩方向

- 主调：暖白纸面（hue 40 左右，S ≤ 25%，明度 L 94–97%）作页面底；卡片纸面略亮（L 97–99%），不用纯白。
- 文字：暖调深墨（hue 30–40，L 12–18%），不用纯黑；次要文字同色相降明度到 L 40–48%，对比度仍 ≥ 4.5:1。
- 强调：低饱和砖红/赭石（hue 10–25，S 30–40%，L 40–48%），用于链接、当前导航项的下划线、主按钮底与焦点环；**不**用于大面积背景。
- 边框：暖灰细线（hue 35，S 12–18%，L 82–88%），1px；分隔线可比边框再浅一档。
- 状态色：错误用同一赭红系但更深（L 35–40%）+ 图标区分，不单独引入高饱和红；成功/警告本阶段不设（全站只读，无提交态）。
- 骨架灰：暖灰（hue 35，L 88–92%），配 1.4s 左右明度脉动。

## 3. 主题 token 清单

> 规则：
> 1. **所有颜色、字号、圆角、间距、阴影、字体都只以 token 名义出现**；组件里禁止写十六进制色值、像素圆角、裸阴影（`box-shadow: 0 2px 6px …`）或裸字体栈。
> 2. 颜色 token 在 CSS 里以 **RGB 通道三元组** 存（如 `--color-paper: 248 244 236;`），Tailwind 用 `rgb(var(--color-paper) / <alpha-value>)` 消费，从而 `bg-paper/60` 这类透明度写法可用。
> 3. 下列「值」是**建议范围**，阶段 5 取定值；阶段 4 只锁名字、用途与影响范围。
> 4. 命名前缀：`--color-*`、`--font-*`、`--text-*`、`--leading-*`、`--radius-*`、`--space-*`、`--shadow-*`、`--texture-*`、`--ring-*`。

### 3.1 颜色（建在 `theme.extend.colors`，取值来自 `--color-*`）

| Token | 建议值（RGB，0–255） | 用途 | 改动影响范围 |
| --- | --- | --- | --- |
| `--color-paper` | 248 244 236（暖白纸） | 页面背景 / 纸底 | 全站 `<body>`、`bg-paper` |
| `--color-surface` | 252 250 245（纸面，略亮于底） | 卡片、书本页、筛选条底 | 所有卡片类组件、`bg-surface` |
| `--color-surface-muted` | 240 235 225 | 次级容器底（打卡格、标签底、代码块底） | 标签/徽章、骨架底、`bg-surface-muted` |
| `--color-ink` | 38 32 27 | 主文字、标题 | 全站正文/标题、`text-ink` |
| `--color-ink-soft` | 110 100 88 | 次文字：日期、摘要、说明、占位标签 | `text-ink-soft`、页脚说明 |
| `--color-ink-faint` | 150 140 128 | 第三级：计数、分隔文字、禁用态文字 | `text-ink-faint` |
| `--color-accent` | 168 92 54（低饱和赭石） | 链接、当前导航项、主按钮底、焦点环 | `text-accent`/`bg-accent`/`ring-accent` |
| `--color-accent-soft` | 240 225 212 | 强调的浅底（选中胶囊底、hover 底） | `bg-accent-soft` |
| `--color-border` | 222 214 200 | 边框、分隔线、卡片描边 | `border-border`/`divide-border` |
| `--color-border-strong` | 196 186 170 | 外框、聚焦前边框（与 border 区分层级） | 输入类/筛选按钮描边、书本页边 |
| `--color-danger` | 138 62 50 | 错误态图标/文字 | `text-danger`，错误组件 |
| `--color-skeleton` | 232 226 214 | 骨架屏底 | 所有骨架块 |

- 阶段 5 需验证的对比度下限：`ink/paper` ≥ 10:1；`ink-soft/paper` ≥ 4.5:1；`accent/paper` ≥ 4.5:1；`ink/accent` ≥ 4.5:1。

### 3.2 字体与字号（建在 `fontFamily` / `fontSize` / `lineHeight`）

| Token | 建议值 | 用途 | 改动影响范围 |
| --- | --- | --- | --- |
| `--font-serif`（标题） | `"Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", Georgia, "Times New Roman", serif` | 全站 h1–h3、站点名、日记标题、书本页标题 | `font-serif`：标题组件、导航站点名 |
| `--font-sans`（中文正文） | `"Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif` | 正文、导航项、按钮、说明 | `font-sans`：全站默认 |
| `--font-latin`（西文/数字） | `"Inter", "Helvetica Neue", Arial, system-ui, sans-serif` | 日期、英文标题片段、数字；接在中文栈前面作为拉丁回退 | `font-latin`，与 sans/serif 拼接 |
| `--font-mono` | `ui-monospace, "JetBrains Mono", "SFMono-Regular", Consolas, monospace` | 代码、slug、标签里的英文 code | `font-mono` |

> 字体来源：**只用系统字体栈 + 可选已安装字体**；不新增 Web Font 依赖、不引 CDN 字体（不新增依赖约束）。若阶段 5 决定自托管字体文件，需用户先确认。

字号层级（移动端最小值 / 桌面端取值；行高随字号成对绑定，不单改）：

| Token | 字号（rem，建议） | 行高 | 用途 |
| --- | --- | --- | --- |
| `--text-display` | 2.25 → 3（36px → 48px） | 1.15 | 首页 Hero 标题、书本页大标题 |
| `--text-h1` | 1.75 → 2.25 | 1.2 | 页面标题 |
| `--text-h2` | 1.375 → 1.625 | 1.3 | 区块标题、日记标题 |
| `--text-h3` | 1.125 → 1.25 | 1.35 | 卡片标题、小标题 |
| `--text-body` | 1 → 1.0625 | 1.75 | 正文、日记全文 |
| `--text-small` | 0.875 | 1.6 | 摘要、说明、导航次要文字 |
| `--text-caption` | 0.75 | 1.5 | 日期、标签、计数、页脚 |

- 字重只用 400 / 500 / 600 / 700 四档；标题 600，正文 400，站点名 600，按钮 500。
- 最小字号 12px（`--text-caption`），正文 ≥ 16px；日期与英文字母开启 `tabular-nums`。

### 3.3 圆角（`--radius-*`）

| Token | 建议值 | 用途 | 改动影响范围 |
| --- | --- | --- | --- |
| `--radius-sm` | 2–4px | 标签胶囊的小底、勾选格、小按钮 | 标签/徽章/打卡格 |
| `--radius-md` | 6–8px | 卡片、按钮、提示条 | 大部分容器 |
| `--radius-lg` | 12–16px | 大卡片、书本页、Hero 容器 | 首页入口卡、书本组件 |
| `--radius-pill` | 9999px | 科目筛选胶囊、状态胶囊 | 筛选条、按钮式导航 |

- 默认倾向：**小圆角**（纸感偏方），禁止超过 16px 的卡片圆角与「大圆角玻璃卡片」风格。

### 3.4 间距（4px 基准，`--space-*`）

| Token | 建议值 | 用途 |
| --- | --- | --- |
| `--space-1` | 4px | 图标与文字、标签内边距 |
| `--space-2` | 8px | 紧凑堆叠、卡片内间距 |
| `--space-3` | 12px | 按钮左右内边距、列表行距 |
| `--space-4` | 16px | 卡片内边距、段落间距 |
| `--space-5` | 20px | 表单类控件间距 |
| `--space-6` | 24px | 移动端页边距、区块内分组间距 |
| `--space-8` | 32px | 区块之间最小间距 |
| `--space-10` | 40px | 区块之间常规间距 |
| `--space-12` | 48px | 桌面端页边距 |
| `--space-16` | 64px | 大区块分隔（首页 Hero 后） |
| `--space-20` | 80px | 页面顶部/底部留白（桌面） |

- 容器最大宽度 `--container-content`：建议 1120px（`max-w-6xl` 量级），正文阅读宽 68ch；不新增 container 以外的新宽度 token 阶段 5 再定。

### 3.5 阴影与纹理（`--shadow-*`、`--texture-*`）

| Token | 建议值 | 用途 | 改动影响范围 |
| --- | --- | --- | --- |
| `--shadow-sm` | `0 1px 0 rgb(var(--color-border) / 0.8)` 或极轻投影 `0 1px 2px rgb(60 45 30 / 0.06)` | 卡片贴纸感：底边一条线胜过投影 | 卡片、标签 |
| `--shadow-md` | `0 2px 8px rgb(60 45 30 / 0.08)` | 可交互卡片 hover、浮层提示 | 入口卡 hover、Tooltip |
| `--shadow-lg` | `0 8px 24px rgb(60 45 30 / 0.12)` | 书本翻页中的页片、浮层容器 | 书本组件页片、下拉层 |
| `--shadow-focus` | `0 0 0 2px rgb(var(--color-paper)), 0 0 0 4px rgb(var(--color-accent))` | 统一焦点环（双层，保证纸底上可见） | 所有可聚焦元素 |
| `--texture-grain-opacity` | 0.02–0.045 | 纸张噪点层不透明度 | body 的纸感底层 |
| `--texture-fiber-opacity` | 0.015–0.03 | 纤维横纹层不透明度 | 同上 |
| `--texture-vignette-opacity` | 0–0.03 | 四角极淡压暗（可关） | 同上 |

- 阴影一律用 `rgb(60 45 30 / …)` 这种暖色阴影，不用纯黑投影；任何 `shadow-*` 之外的裸 `box-shadow` 不允许（`--shadow-focus` 例外，由工具类消费）。

### 3.6 3D 翻页局部彩蛋的 token 边界

| Token | 建议值 | 用途 |
| --- | --- | --- |
| `--book-perspective` | 1200–1600px | 仅书本组件容器的透视 |
| `--book-page-rotate` | 0–180deg（运行时由组件算） | 页片翻转角度 |
| `--book-duration` | 480–640ms | 翻页时长 |
| `--book-ease` | `cubic-bezier(0.25, 0.1, 0.25, 1)` | 翻页缓动 |

- 这些 token **只能被 `components/Book*`（阶段 9）消费**；其他组件引用视为违规（阶段 8 评审时检查）。
- 3D 效果开启条件：`prefers-reduced-motion: no-preference` + 指针设备支持 hover/触屏拖拽 + JS 可用；不满足时直接用普通列表视图，列表视图是**默认可读版本**，不依赖 3D 层。

## 4. 改动成本表（本轮核心）

### 4.1 硬门槛（写死）

> **换整套主题（颜色 / 字体 / 圆角 / 阴影 / 纸纹理）只允许改两个文件：`assets/css/tokens.css` 与 `tailwind.config.ts`（`tailwind.config`）。任何需要逐组件改色、改圆角、改字体的方案一律判为不合格，须重新设计 token 层。**

**这条怎么被保证成立**：

1. **单一定义点**：所有原始值只写在 `assets/css/tokens.css` 的 `:root` 块里；`tailwind.config` 不写任何色值，只做「工具类名 → `var(--token)`」的映射（`colors.paper = 'rgb(var(--color-paper) / <alpha-value>)'`，其余同理）。
2. **组件只用语义类名**：组件写 `bg-surface text-ink border-border rounded-md shadow-sm font-serif`，不写 `bg-[#faf7f0]`、`rounded-[6px]`、`text-[15px]`、`shadow-[0_2px_8px_#000]`，不写 `style="color:…"`。
3. **禁用任意值逃生舱**：阶段 5 在 Tailwind 配置里不放行任意值工具类（禁用 `bg-[…]` / `text-[…]` 类写法）；代码评审 + 阶段 17 验收各跑一次 `grep` 检查（`#[0-9a-fA-F]{3,8}`、`rgb(`、`px` 字面量、`box-shadow:`）在 `pages/`、`components/`、`layouts/` 下为零命中（`tokens.css` 与 `tailwind.config` 除外）。
4. **纸纹也是 token**：纸感层由 `--texture-*` 控制，写在 `tokens.css` 的 body 规则或一个全站伪元素里；换主题时可整体关掉（不透明度置 0），不需要逐个页面删。
5. **3D 彩蛋的 token 独立成组**（§3.6），换主题时不动它们也不影响平铺页面；若主题要求「纯平铺」版本，把 `--book-*` 相关类不启用即可，不牵连其他文件。
6. **验证方式**：阶段 5 交付时做一次「只改 `tokens.css`」的灰阶/深色试改演示（临时值，不提交）证明无组件依赖；阶段 17 验收把这条列为硬性检查项。

### 4.2 成本表

| 视觉要素 | 改它要动的文件 | 改动成本 | 说明 |
| --- | --- | --- | --- |
| 整套主题（色板 + 字体 + 圆角 + 阴影 + 纸纹） | `assets/css/tokens.css` + `tailwind.config.ts`（≤ 2 文件） | 低 | 硬门槛；组件零改动。前提：遵守 §4.1 的 1–6 |
| 只改色板（暖白纸 → 更深米色 / 淡冷灰） | `assets/css/tokens.css` | 极低 | 只改 `--color-*` 的 RGB 三元组；对比度需复验（§3.1 下限） |
| 只改字体 | `assets/css/tokens.css`（+ 若换字体来源需 `nuxt.config.ts` 加字体链接，属新增依赖需确认） | 低 | 只改 `--font-*` 栈；系统字体栈不出依赖 |
| 只改字号层级 | `assets/css/tokens.css` + `tailwind.config.ts`（`fontSize` 的 `[size, lineHeight]` 对） | 低 | 两文件都动，仍 ≤ 2 |
| 只改圆角 / 间距 / 阴影 | `assets/css/tokens.css`（若新增档位再动 `tailwind.config.ts` 暴露新类名） | 低 | 已有档位只改数值就 1 文件 |
| 改纸纹理强度或关闭 | `assets/css/tokens.css` | 极低 | `--texture-*` 不透明度；关闭置 0 即可 |
| 改导航高亮样式 | 组件（`components/AppHeader.vue` 等）的语义类 | 中 | 用 token 类名，不改原始值；成本在组件逻辑而非主题 |
| 改 3D 翻页观感（透视/时长/缓动） | `assets/css/tokens.css` | 低 | 只动 `--book-*`；仅书本组件消费 |
| 改 3D 翻页行为（翻页方式、降级判定） | `components/Book*.vue`（阶段 9） | 高 | 组件逻辑；不影响其他页面 |
| 换一种完全不同的排布/布局（留白节奏、栅格） | `assets/css/tokens.css`（间距/容器宽）+ 页面布局组件 | 中–高 | 属布局改动，不属换主题；本表只标「需触及组件」 |
| 新增一个颜色 token | `assets/css/tokens.css` + `tailwind.config.ts` | 低 | 两文件；组件才能用新类名 |
| 增加一个依赖（图标库/动画库/字体 CDN） | `package.json` + 配置 | 需用户确认 | 本阶段与阶段 5 默认不加 |
| 把某个组件的视觉单独改掉（不通过 token） | 该组件 | **不合格** | 违反 §4.1，须改为新增 token 或在 token 层解决 |

## 5. 参考方向（3–5 个，文字描述；不贴图、不生成图片）

| # | 方向 | 取什么 | 不取什么 |
| --- | --- | --- | --- |
| R1 | **摊开的讲义 / 手帐纸页**（纸质笔记手帐） | 暖白纸底、细横线/细边框、衬线标题、标签像贴纸一样用浅色块、留白多 | 手写字体、胶带/贴纸装饰、彩色马克笔涂块 |
| R2 | **日式文库本 / 文芸杂志排版** | 窄行宽正文（68ch）、大留白、细分隔线、页码/章节号式的小字标注、衬线标题配无衬线正文 | 竖排正文、复杂的多栏杂志排版（移动端不可读） |
| R3 | **学术预印本 / 学位论文封面** | 克制的层级（H1/H2/正文三段落差明确）、编号与日期用等宽数字、引用块/脚注式的次级信息 | 冷蓝灰配色、密集的表格/公式风格、僵硬的高校公章感 |
| R4 | **早期个人主页 / 静态 gardener 站**（朴素个人站） | 单栏、无装饰的导航、文字优先、图片只在需要处出现、很轻的 hover 反馈 | 复古像素字体、满屏荧光色链接、marquee 动画 |
| R5 | **图书馆阅览室 / 旧书摊** | 纸张叠放感（卡片双层边：1px 细边 + 底边微阴影）、书脊式侧边色条、低饱和赭石强调 | 深木色重质感、繁复的花纹、做旧污渍 |

**综合方向（本项目的取法）**：R1 的纸感底色 + R2 的留白与行宽 + R3 的信息层级 + R4 的朴素导航 + R5 的卡片贴纸感与赭石强调；3D 翻页彩蛋只加在 R1 的「书页」隐喻上，且锁定在生活记录日记区。

## 6. 纸感如何用纯 CSS 实现（不新增图片资源）

目标：看起来像纸、但不使用任何 `.png` / `.jpg` / 独立 SVG 文件；不新增 `public/images/` 下的装饰资源；不新增依赖。

层级（从下到上，全站 body 上叠加，或由一个全站装饰伪元素承担）：

1. **纸底色**：`background-color: rgb(var(--color-paper))`（暖白，非纯白）。这是主层，其他效果都是它的微调。
2. **纤维横纹**：`repeating-linear-gradient(0deg, rgb(120 100 70 / var(--texture-fiber-opacity)) 0 1px, transparent 1px 3px)` —— 极低透明度的水平细纹，模拟纸纤维方向。移动端可关（媒体查询里置 0），避免高频纹理闪烁。
3. **颗粒噪点**：`background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='1'/></svg>")` 叠在最上，整体 `opacity: var(--texture-grain-opacity)`，`background-size: 180px 180px`，`mix-blend-mode: multiply`。**这是内联 data URI 的 SVG，不是图片文件**；它不发起额外网络请求、不入仓库素材目录。
4. **四角微压暗（可选）**：`radial-gradient(120% 100% at 50% 0%, transparent 60%, rgb(90 70 40 / var(--texture-vignette-opacity)) 100%)`；默认极淡，主题可关。
5. **细边框与分隔**：`border: 1px solid rgb(var(--color-border))`；卡片用 `--shadow-sm`（底边一条线 + 极轻投影）叠出「一叠纸」的感觉，而不是大圆角投影。
6. **叠纸感（卡片）**：`--color-surface` 比 `--color-paper` 亮一档 + 1px 描边 + 底边 1px 线；需要强调时加 `--shadow-md`，仅 hover 出现。
7. **印刷感文字**：正文用暖墨色 + 1.75 行高；标题用衬线 + 稍紧行高；日期/编号用 `font-variant-numeric: tabular-nums`，像页码。

**性能与可访问性约束**：

- 纹理层 `pointer-events: none`、`aria-hidden="true"`，不进入可访问性树，也不拦截点击。
- 纹理层只在 `<body>` 的一个固定底层/伪元素上渲染一次，不随滚动重绘多个层（避免模糊/混合模式造成长列表滚动掉帧）。
- `prefers-reduced-motion: reduce` 时不做骨架脉动与翻页动画；纸纹静态，不影响理解。
- 对比度以「纹理叠上后的实际渲染色」复核：纹理不透明度上限 0.045，按 §3.1 下限验算仍达标（阶段 5 具体值定下来后复验一次）。
- 不依赖 `backdrop-filter`、不依赖外部图片、不依赖 WebGL。

## 7. 空状态与占位（沿用阶段 3）

- 空状态占位图 **沿用 IA.md §5 的约定**：纯 CSS / 内联 SVG 线稿（书页、勾选清单、日历、文件、画框），**不新增图片资源**，不放外链图，不生成本轮图片。
- 线稿用 `currentColor` 或 `--color-ink-faint` / `--color-border-strong` 描边，线宽 1.5px，尺寸建议 96–120px，整体不透明度 0.6–0.8；深色/换主题时随 token 走。
- 空状态容器不加阴影、不加卡片投影，只保留留白与文字层级（标题 `--text-h3`、说明 `--text-small`）。
- 错误态带 `--color-danger` 图标（线稿同样风格），与空态在颜色和图标上均可区分；错误态不展示技术信息（IA.md §5.3）。

## 8. 给阶段 5 / 8 的落点约定

| 阶段 | 按本文做什么 |
| --- | --- |
| 5 设计系统 | 把 §3 的建议范围取成定值写入 `docs/DESIGN_SYSTEM.md`，产出 `assets/css/tokens.css` 的 token 表与 `tailwind.config` 的映射（colors/fontFamily/fontSize/lineHeight/borderRadius/spacing/boxShadow/ring）；验证 §3.1 对比度下限；做一次「只改 tokens.css」的试改证明 §4.1 硬门槛；定下焦点环与可聚焦元素规则 |
| 6 骨架 | `tokens.css` 落地（`:root` 全部 token + body 纸感层）；页面骨架只用语义类名，不出现十六进制/像素字面量 |
| 8 组件库 | 按钮、卡片、标签、导航项、筛选胶囊、空态/错误/骨架组件全部消费语义 token 类；组件内禁止任意值写法；3D 相关 token 只给阶段 9 |
| 9 3D 书本 | 只消费 `--book-*` 与 `--radius-lg` / `--shadow-lg`；默认列表视图不依赖 3D token |

## 9. 本轮范围外

- 不写 `tokens.css`、不写 `tailwind.config`（阶段 5/6）。
- 不做具体 UI 稿、不写组件、不改任何页面、不生成或引入图片。
- 不新增依赖（含字体 CDN、图标库、动画库）。
- 不新增页面、不改技术栈。
