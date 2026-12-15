---
name: 途越汽车官网与 CMS · 旗舰展厅
description: 「旗舰展厅」视觉系统：冷银灰展台 + 白色圆角展板 + 曜石黑 + 罗索红点缀，参考豪华汽车官网的展厅气质
colors:
  brand: '#15181d'
  brand-strong: '#0c0e12'
  brand-soft: '#f2f4f6'
  brand-line: '#cdd2d9'
  brand-50: '#f2f4f6'
  brand-100: '#e5e8ec'
  brand-200: '#cdd2d9'
  brand-300: '#a7afb9'
  brand-400: '#737c88'
  brand-500: '#4b535e'
  brand-600: '#15181d'
  brand-700: '#0c0e12'
  brand-800: '#07080a'
  brand-900: '#030405'
  accent: '#d10a1f'
  accent-strong: '#a30616'
  accent-soft: '#fce8ea'
  accent-100: '#fce8ea'
  accent-200: '#f7c7cc'
  accent-300: '#ee8a93'
  gold: '#a97d16'
  gold-bright: '#e2bd63'
  gold-soft: '#fbf1d8'
  gold-line: '#ecd59a'
  hero-900: '#0a0c0f'
  hero-800: '#12151a'
  hero-700: '#1c2128'
  neutral-0: '#ffffff'
  neutral-25: '#fbfcfd'
  neutral-50: '#f6f7f9'
  neutral-100: '#eef0f3'
  neutral-150: '#e9ecf0'
  neutral-200: '#dfe3e8'
  neutral-300: '#c9ced6'
  neutral-400: '#98a0ab'
  neutral-500: '#6b7480'
  neutral-600: '#4e5661'
  neutral-700: '#343a43'
  neutral-800: '#20242a'
  neutral-900: '#0f1115'
  ink: '#0f1115'
  ink-soft: '#343a43'
  ink-muted: '#4e5661'
  ink-inverse: '#f6f7f9'
  surface: '#ffffff'
  surface-sunken: '#eef0f3'
  surface-muted: '#f6f7f9'
  canvas: '#eef0f3'
  line: '#dfe3e8'
  line-soft: '#eef0f3'
  highlight: '#f7e7b8'
  carbon-blue: '#16324a'
  success: '#157a4c'
  success-soft: '#e6f4ed'
  success-line: '#b7dfc9'
  warning: '#955206'
  warning-soft: '#fff1dc'
  warning-line: '#f1d39e'
  danger: '#b31323'
  danger-strong: '#8a0d1a'
  danger-soft: '#fce8ea'
  danger-line: '#f2b5bc'
  info: '#15181d'
  info-soft: '#f2f4f6'
typography:
  body:
    fontFamily: "'Manrope Variable', 'Noto Sans SC Variable', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'Segoe UI', sans-serif"
    fontSize: '15px'
    lineHeight: 1.7
  display:
    fontFamily: "'Manrope Variable', 'Noto Sans SC Variable', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif"
    fontSize: '50px'
    lineHeight: 1.14
  mono:
    fontFamily: "'JetBrains Mono', 'SFMono-Regular', Consolas, monospace"
    fontSize: '12px'
    lineHeight: 1.5
  scale:
    - 11px
    - 12px
    - 13px
    - 15px
    - 17px
    - 21px
    - 26px
    - 32px
    - 40px
    - 50px
rounded:
  xs: '8px'
  sm: '12px'
  md: '14px'
  lg: '20px'
  xl: '28px'
  pill: '999px'
spacing:
  unit: '4px'
  section: '48px'
components:
  button-primary:
    backgroundColor: '{colors.brand}'
    textColor: '{colors.ink-inverse}'
    rounded: '{radius.sm}'
    height: '40px'
  button-primary-hover:
    backgroundColor: '{colors.accent-strong}'
    textColor: '{colors.ink-inverse}'
  card:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.ink}'
    rounded: '{radius.lg}'
    borderColor: '{colors.line}'
    shadow: '0 1px 2px rgb(15 17 21 / 6%), 0 1px 1px rgb(15 17 21 / 4%)'
  tag:
    backgroundColor: '{colors.brand-soft}'
    textColor: '{colors.brand-700}'
    rounded: '{radius.pill}'
---

# Design System: 途越 · 旗舰展厅（Gran Turismo Showroom）

> 本文件是当前生产视觉系统。设计变量唯一来源：`packages/ui/src/tokens.css`（配套 `base.css`、`element-theme.css`）。改任何页面之前先读这里，新增颜色/字号/圆角必须先落到 tokens 再引用。

## Overview

**Creative North Star：**「把官网当成一间旗舰展厅来布展」

冷银灰的展厅地坪（`#eef0f3`）铺满整页，白色哑光展板（`#ffffff`，20px 圆角，柔和多层落影）浮在上面——车型、活动、经销商、表单都是展板，不是贴在纸上的文本框。曜石黑（`#15181d`）承担全部结构性的「重量」：按钮、标题、导航下划线。罗索红（`#d10a1f`）是唯一的高饱和声部，只盖在行动按钮、选中态、差异标记和角标上，绝不当背景大面积铺开。深色碳纤舞台（`#0a0c0f`/`#12151a`/`#1c2128`）只留给首页 Hero 与页脚，形成「进店—到暗房看车—出门」的明暗节奏。香槟金（`#a97d16`/`#e2bd63`）只在深色舞台上的价格与铭牌做微点缀。

这套语汇参照的是奔驰 / 法拉利 / 宝马 / 兰博基尼官网的展厅模板：大留白、单一大图、克制的强调色、厚实圆润的圆角展板、清晰的数字排版。但**没有**沿用任何一家的品牌标识、字号字标或版式细节，也没有落入汽车站常见的「深蓝 + 金属银 + 速度线」：

- 页面底色是冷银灰而不是深蓝或纯白，白展板因此有「浮起」的层次；
- 主行动色是罗索红而非品牌蓝，且红只做点睛；
- 字体是 Manrope（拉丁与数字）+ 思源黑体（中文），没有用被滥用的 Inter / Roboto / Geist / Space Grotesk 一类；
- 圆角偏大且有层级（控制件 8–12px，展板 20px，舞台 28px，标签 999px），圆润但不糊成一片；
- 阴影是低对比多层的自然落影，不是发光或彩色投影。

**Key Characteristics：**

- 主色曜石黑 `#15181d`，强调罗索红 `#d10a1f`（悬停 `#a30616`），页面底色冷银灰 `#eef0f3`，展板纯白 `#ffffff`。
- 版心 1200px、窄栏 720px、留白 24px（≤900px 20px，≤640px 16px）；页头高 68px。
- 间距只走 4px 栅格（4/8/12/16/24/32/48/64/88）。
- 卡片默认 20px 圆角 + 1px 冷灰描边 + `--shadow-sm`，悬停抬升 4px 并换 `--shadow-md`。
- 标题字重粗（600–800），中文正文行高 1.7；英文大写 eyebrow 全部取消，区块标题就是一句中文标题。
- 数字与价格用 Display 字体 + `tabular-nums`，等宽字体只服务参数表与编号。

## Colors

每个色都指回一种真实材料：展厅白墙、冷银灰展台、曜石黑暗房、罗索红车漆、香槟金铭牌、仪表盘状态灯。

### Primary — 曜石黑（展车暗房黑绒）

- **`--color-brand` = `#15181d`**：主按钮底、正文标题、选中态、品牌方块。
- **`--color-brand-strong` / `-700` = `#0c0e12`**：主按钮与文字链悬停。
- **`--color-brand-soft` / `-50` = `#f2f4f6`**：柔和信息底。
- **`--color-brand-line` / `-200` = `#cdd2d9`**：信息描边。

### Accent — 罗索红（Rosso Corsa 车漆与卡钳）

- **`--color-accent` = `#d10a1f`**：首页主 CTA、Hero 角标、焦点环、对比差异左标线、活动轮播当前点。
- **`--color-accent-strong` = `#a30616`**：小字与悬停态（白底上对比度 ≥ 7:1）。
- **`--color-accent-100` / `-200` / `-300` = `#fce8ea` / `#f7c7cc` / `#ee8a93`**：浅底、描边、深底上的高亮字。
- 使用纪律：一屏红色面积不超过 5%，只出现在「下一步做什么」和「哪里不同」上。

### Gold — 香槟金（旗舰铭牌）

- **`--color-gold` = `#a97d16`**、**`--color-gold-bright` = `#e2bd63`**（深色舞台上的价格与高光）、`--color-gold-soft` = `#fbf1d8`、`--color-gold-line` = `#ecd59a`。

### Hero 深色舞台 — 碳纤

- `--color-hero-900` = `#0a0c0f`（Hero 外底、页脚、图片舞台底）
- `--color-hero-800` = `#12151a`（Hero 图区底）
- `--color-hero-700` = `#1c2128`（Hero 内嵌卡片）

### Neutral — 冷银灰阶梯（铝合金轮毂与展台压条）

- `--color-neutral-0` = `#ffffff` 纯白展板；`-25` `#fbfcfd`；`-50` `#f6f7f9` 冷瓷白（表头、骨架）；`-100` `#eef0f3` 展台浅灰（页面底色 `--color-surface-sunken`）；`-150` `#e9ecf0`；`-200` `#dfe3e8` 分割线 `--color-line`；`-300` `#c9ced6`；`-400` `#98a0ab`（深底上的次要字）；`-500` `#6b7480`；`-600` `#4e5661` 次级文字 `--color-ink-muted`；`-700` `#343a43` `--color-ink-soft`；`-800` `#20242a`；`-900` `#0f1115` 主文字 `--color-ink`。
- `--color-ink-inverse` = `#f6f7f9`：深底白字。
- 页面底 `--color-surface-sunken` (`#eef0f3`)，展板 `--color-surface` (`#ffffff`)，浅底 `--color-surface-muted` (`#f6f7f9`)。

### Semantic — 仪表盘状态灯

- **成功** `--color-success` `#157a4c` / soft `#e6f4ed` / line `#b7dfc9`（审核通过、在售）。
- **提醒** `--color-warning` `#955206` / soft `#fff1dc` / line `#f1d39e`（待处理，soft 底上对比度 ≥ 4.5:1）。
- **告警** `--color-danger` `#b31323` / strong `#8a0d1a` / soft `#fce8ea` / line `#f2b5bc`。
- **信息** `--color-info` = 曜石黑，soft = brand-50。
- **特殊钉住** `--color-highlight` `#f7e7b8`（对比差异行高亮）、`--color-carbon-blue` `#16324a`（AI 对话用户气泡，e2e 断言钉住，不可改）。

## Typography

**Display / Sans：** `'Manrope Variable', 'Noto Sans SC Variable', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'Segoe UI', sans-serif`。拉丁字母与数字用 Manrope（几何、略圆、现代），中文落到思源黑体（Noto Sans SC）。**Mono：** `JetBrains Mono`，只用于参数表数值、车型编号、代码样文本。

中文排版规则写在 `base.css`：正文 `line-height: 1.7`、`text-autospace` / `text-spacing-trim`（支持的浏览器自动压标点间距）、字重对比优先于字号堆叠、标题 `letter-spacing: 0` 不强行加宽。全站不使用宋体，也不使用 uppercase 英文小标签。

### Type Scale（`tokens.css` 中为 `--text-*`，禁止在页面写 px）

- `--text-4xl` 50px / 1.14 / 800：首页 Hero 大标题（`clamp(32px, 4.2vw, 50px)`）。
- `--text-3xl` 40px / 1.14 / 800：页面一级标题上限、Hero 事实数字。
- `--text-2xl` 32px / 1.14 / 700–800：页面标题、车型详情名称、活动详情名称。
- `--text-xl` 26px / 1.2 / 700：首页区块标题、空态标题。
- `--text-lg` 21px / 1.3 / 600–700：卡片标题（车型名、活动名）、品牌字标。
- `--text-md` 17px / 1.45 / 500：Hero 导语、页面导语。
- `--text-base` 15px / 1.7 / 400：中文正文默认。
- `--text-sm` 13px / 1.6 / 400–500：次要说明、筛选标签。
- `--text-xs` 12px / 1.5 / 500：表格辅助信息、角标。
- `--text-2xs` 11px / 1.4 / 600：仅单位、极小角标。

字重：400/500/600/700/800；行高：`--leading-tight` 1.14 / `snug` 1.36 / `normal` 1.7 / `relaxed` 1.85；字距：`--tracking-wide` 0.02em / `wider` 0.04em（只用于全大写拉丁短串，如价格单位），中文标题不加字距。

## Layout

版心 `--container-max: 1200px`，窄栏 720px，左右留白 24px（≤900px 20px，≤640px 16px），页头 68px 吸顶。页面结构：`main` 顶部 32px 间距，区块间距 `clamp(48px, 6vw, 64px)`；卡片网格：车型 3 列（≥1024）/ 2 列（641–1023）/ 1 列（≤640），活动 `auto-fill minmax(300px, 1fr)`。后台：左侧分组侧栏 + 顶栏面包屑 + 内容区（Element Plus 组件经 `element-theme.css` 映射）。断点：手机 ≤ 640 / 平板 641–900 / 小桌面 901–1023 / 桌面 ≥ 1024。

## Elevation & Depth

阴影是「展板在冷灰展台上的自然落影」：低对比、多层、无彩色。

**Shadow Vocabulary**

- `--shadow-sm`: `0 1px 2px rgb(15 17 21 / 6%), 0 1px 1px rgb(15 17 21 / 4%)` — 展板静止态。
- `--shadow-md`: `0 10px 30px rgb(15 17 21 / 10%), 0 2px 8px rgb(15 17 21 / 5%)` — 展板悬停、页头、气泡工具条、轮播箭头。
- `--shadow-lg`: `0 24px 60px rgb(15 17 21 / 16%), 0 6px 16px rgb(15 17 21 / 6%)` — 模态框、抽屉、对比条。
- `--shadow-focus`: `0 0 0 2px var(--color-surface), 0 0 0 4px var(--color-accent)` — 键盘焦点环。
- `--shadow-hero`: `0 30px 80px rgb(0 0 0 / 48%)` — 仅首页 Hero 深色舞台。

悬停抬升：展板 `translateY(-4px)`，按钮 `translateY(-1px)`，图片 `scale(1.02–1.045)`；`prefers-reduced-motion` 下全部关闭。动效时长 140 / 220 / 320ms，缓动 `cubic-bezier(0.2, 0.7, 0.2, 1)`，不弹跳。

## Shapes

圆角随体量递增：`--radius-xs` 8px（输入框、标签、小按钮）→ `--radius-sm` 12px（按钮、缩略图、小控件）→ `--radius-md` 14px（媒体、纸片）→ `--radius-lg` 20px（展板、卡片、筛选卡）→ `--radius-xl` 28px（Hero、画廊舞台、大区块、对话流）→ `--radius-pill` 999px（标签、分页、更多链接、对比条按钮）。**内容模块一律用 20px 以上的大圆角**；按钮与输入用 12px 保持可点按的清晰边界；标签与工具条用胶囊。全站禁止直角模块。

## Components

**Buttons（`AppButton`）** — primary 曜石黑底冷白字，hover 变罗索深红并轻抬 1px；secondary 白底冷灰描边，hover 边框转墨；ghost / danger / link 沿用。高度 sm 32 / md 40 / lg 48，`--radius-sm`，字重 600。一屏只允许一个主行动；首页 Hero 的 CTA 直接用红色以强调「进店看车」。

**Tags（`AppTag`）** — 胶囊形，高度 22/24/28，字重 600，soft 为默认，solid 用于推荐/进行中，accent 色用于强推荐。

**Cards（`AppCard`、`CarCard`、`ActivityCard`）** — 白展板、20px 圆角、1px `--color-line`、`--shadow-sm`；媒体区底 `--color-hero-900` 并裁圆角，图片 hover 放大；正文内边距 24px；悬停 `--shadow-md` + 上移 4px。卡片内不再套第二层卡片（参数分组卡、配置组是平级分组，不是卡片套卡片）。

**Section headings（`SectionHeading`）** — 中文主标题 + 可选描述，标题 `clamp(26px, 2.4vw, 32px)` Display 字体；保留 `eyebrow` prop 只为测试兼容，页面不再传英文大写 eyebrow。

**Navigation（`SiteHeader`）** — 白底吸顶、底部 1px 冷灰线 + `--shadow-sm`；左侧 34px 曜石黑圆角方块 + 品牌名；右侧链接 hover 浅灰底，当前页字重 600 + 2px 罗索红短下划线；≤900px 抽屉面板圆角 20px + `--shadow-md`。页脚 `--color-hero-900`，次要字 `--color-neutral-400`（4.5:1 以上）。

**Home Hero（`HomeHero`）** — 唯一深色舞台：`--color-hero-900` 大圆角（28px）+ `--shadow-hero`，左文右车卡；标题两行，第二行 `--color-accent-300`；主 CTA 罗索红胶囊前身（12px 圆角），次 CTA 半透明描边；下方三项事实数据。右卡是白色「热门车型 TOP1」角标 + 16:10 车图 + 香槟金价格。**标题上方不放任何胶囊小标签。**

**Detail pages** — 画廊/封面使用大圆角（28px）白色或深色舞台 + `--shadow-md`；事实栏、参数分组、配置器都是白展板；价格用 Display 大号数字；次要操作是胶囊形文字链。

**Admin（`element-theme.css`）** — 不改后台源码视觉，只做 Element Plus 变量映射：primary `#15181d`、success `#157a4c`、warning `#955206`、danger `#b31323`；卡片 20px 圆角 + `--shadow-sm`；按钮 12px 圆角 600 字重；标签胶囊；输入框 12px 圆角；弹窗/抽屉 20px 圆角。`main.ts` 引入顺序固定：EP 默认样式 → tokens → base → element-theme。

## Do's and Don'ts

### Do

- **Do** 所有颜色、字号、间距、圆角、阴影、动效只从 `tokens.css` 取；页面与组件不写十六进制色值或字面字号。
- **Do** 内容模块用 20px 以上圆角（`--radius-lg` / `--radius-xl`），按钮与输入用 `--radius-sm`，标签与工具条用 `--radius-pill`。
- **Do** 红色只用于行动、选中与差异；一屏红色面积克制在 5% 以内。
- **Do** 保留加载 / 空 / 错误 / 有数据四态，空态给下一步，错误态给重试。
- **Do** 保持键盘可达、`:focus-visible` 焦点环、图片 alt、图标按钮 aria-label；深底次要字用 `--color-neutral-400` 保证 ≥ 4.5:1。
- **Do** 保持 375px 无横向滚动，后台表格 ≤ 900px 横向滚动且操作列可见；640 / 900 / 1024 三档断点逐一验证。
- **Do** 中文正文行高 1.7，标题不受中文字距影响；价格和参数用 `tabular-nums`。
- **Do** 保持后台 `element-theme.css` 在 Element Plus 默认样式之后引入。

### Don't

- **Don't** 使用 Inter、Roboto、Geist、Fraunces、Playfair Display、Cormorant、Lora、Crimson、Newsreader、Syne、Space Grotesk、Space Mono、DM Sans、Outfit、Plus Jakarta Sans、Instrument Sans 等被滥用的字体。
- **Don't** 在标题上方放英文大写 eyebrow 小标签或胶囊 chip。
- **Don't** 使用 `backdrop-filter: blur()` 玻璃拟态、蓝青/紫蓝渐变、深色霓虹光晕、圆角方块图标托底、卡片套卡片、灰字压彩色底、双轴网格背景。
- **Don't** 用蓝灰或金属银作为大面积页面底色；页面底色只能是冷银灰 `#eef0f3` 或纯白展板。
- **Don't** 把罗索红铺成大色块背景或渐变；它是点睛不是底色。
- **Don't** 把模块做成直角或 4px 小圆角；也不要退回纸墨复古风（暖米色底 + 墨线 + 宋体）。
- **Don't** 在页面或组件里写未入册的色值；地图 SDK 只能使用本文件已登记的颜色（聚焦标记 `#d10a1f`、普通标记 `#ffffff`）。

## Assets（演示图片出处）

- `apps/web/public/mock/cars/ty-<id>.webp` / `ty-<id>-1.webp`（主图）与 `ty-<id>-2.webp`（画廊第二张）：14 台车型各 3 张，全部为 2026-12-15 重设计期间用 AI 生成的棚拍展车图（深色展厅舞台、单车主主体、16:10 裁切 1600×1000、WebP q84）；`-2` 为主图 1.14× 紧裁。源文件与联系表留在 `.impeccable/gen/cars/` 与 `.impeccable/gen/preview/contact-sheet.jpg`。
- `apps/web/public/mock/activities/activity-001.webp`：金秋山路上的红色 SUV，16:9 裁切 1600×900，WebP q86，源图 `.impeccable/gen/activities/activity-001.png`。
- 所有图片仅作演示数据，与真实在售车型无关；页面 `alt` 写车型名 + 车身形式，不写营销词。
- 字体文件来自 `@fontsource-variable/manrope` 与 `@fontsource-variable/noto-sans-sc`，随构建产物自托管，不请求第三方字体 CDN。
