# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **官网访客（主）**：潜在购车用户与品牌关注者。在手机或桌面上比较车型、查参数与价格、用 AI 描述需求获得推荐、做最多 4 款车的参数对比、了解品牌活动、查找经销商门店并规划到店。
- **后台管理员（次）**：编辑、审核、超级管理员三类固定角色。编辑负责车型、活动、门店内容的录入、编辑、上下架与提交审核；审核负责通过/驳回发布；超级管理员额外管理配置项与管理员账号。工作场景是日常内容维护、审核发布与查看运营数据。

## Product Purpose

途越汽车品牌官网与内容管理系统：以结构化内容展示在售车型、品牌活动与经销商网络，并通过 AI 选车助手与车型对比帮助访客高效做出购车决策；后台让内容团队低成本维护内容、控制上线质量并查看访问/推荐/对比等运营数据。官网一期聚焦「展示 + 选车决策」，在线购车、支付、留资与线索管理明确不做；新闻资讯明确不做；多语言框架预留但一期仅中文。

## Positioning

只基于真实车型库数据作答的 AI 选车（推荐 2–3 款并说明理由、支持追问、可跳转详情/对比），叠加最多 4 款车型的逐项参数对比与差异高亮；推荐不虚构参数，无匹配时如实说明并引导调整条件。后台与官网共享同一套车型/配置/参数契约，内容变更经审核后上线。

## Operating Context

- 访客以中文为主，在移动端与桌面端浏览；官网断点 640 / 900 / 1024，要求 375px 无横向滚动。
- 访客核心路径：首页 → 车型列表（筛选/排序同步 URL）→ 车型详情（参数、选配、加入对比）→ 对比 / AI 推荐 → 经销商 → 到店。
- 后台为桌面为主的 CMS：登录 → 数据看板工作台 → 车型管理/上下架/审核 → 活动/门店/配置项/管理员维护。
- 技术环境：pnpm monorepo；Vue 3.5 + Vite + vue-router 5 + Pinia；apps/web(5173)、apps/admin(5174，Element Plus)、apps/api(NestJS 3000，本次不改)。

## Capabilities and Constraints

- 官网 8 个业务页面：`/`、`/cars`、`/cars/:id`、`/activities`、`/activities/:id`、`/dealers`、`/ai`、`/compare`；另有 `/design-system` 视觉验收页与 404。
- 后台 9 个页面：Dashboard、Login、Cars、CarPublish、Reviews、Activities、Dealers、Configs、AdminUsers。
- 数据页面覆盖加载 / 空 / 错误 / 有数据四态；列表筛选与分页状态可恢复到 URL。
- 视觉唯一来源：`packages/ui/src/tokens.css`，外加 `base.css`、`element-theme.css` 与共享组件 AppButton / AppCard / AppTag / SectionHeading。
- 本次为全站视觉重设计（替换视觉世界），不改动：`apps/api`、`packages/contracts`、路由表、Pinia Store、`api.ts`、埋点、i18n、表单校验、任何数字与事实文案；不改 e2e 用例、`data-testid`、`aria-label`。
- 后台只允许改 `element-theme.css`，并保持 `apps/admin/src/main.ts` 中 Element Plus 默认样式在前、主题映射在后的引入顺序。
- 价格格式 `¥18.99 万`（`formatPriceRange`），金额以分存储。
- 一期仅中文；产品不提供试驾预约、在线支付、新闻资讯、线索表单。

## Brand Commitments

- 品牌名：途越汽车 / TUYUE AUTO。
- 语言：简体中文（一期）。
- 本次重设计硬约束（用户指定，绑定）：禁用字体 Inter、Roboto、Geist、Fraunces、Playfair Display、Cormorant、Lora、Crimson、Newsreader、Syne、Space Grotesk、Space Mono、DM Sans、DM Serif、Outfit、Plus Jakarta Sans、Instrument Sans；JetBrains Mono 只用于数字、价格、参数表；颜色须从真实材料取色（车漆清漆层、展厅地坪、织物座椅、仪表盘背光、纸质说明书等）并说明每种色的材料来源；中文排版单独处理（字体栈含实际可用的中文黑体/宋体，字距行高与标点压边按中文习惯）。
- 禁用：蓝青/紫蓝渐变、cyan-on-dark 霓虹、eyebrow 大写小标签、玻璃拟态 blur、圆角方块图标托底、胶囊按钮当默认按钮、卡片套卡片、灰字压彩色底、双轴网格背景；禁止「深蓝 + 金属银 + 速度线」的汽车品类模板。

## Evidence on Hand

- 需求与范围：`docs/途越官网与后台管理系统PRD.docx`、`docs/用户故事.docx`、`docs/需求梳理说明.docx`。
- 现视觉系统：`packages/ui/src/tokens.css`、`base.css`、`element-theme.css`、`docs/design/设计规范.md`（V1.2）。
- Mock 数据与图片：`packages/test-utils`、`apps/web/public/mock/cars/*.webp`、`/mock/activities/*.webp`（真实车型名与参数来自车型库）。
- 无真实用户评价、案例、客户 logo、真实摄影棚素材可引用；不得虚构销量、口碑、奖项或商业数据。

## Product Principles

1. **只讲车型库里查得到的事实**：参数、价格、推荐理由都可回溯到入库数据；没有就如实说明。
2. **先帮访客做决定，再展示品牌**：对比、AI 推荐、到店路线是核心动作，视觉为决策服务而不是装饰。
3. **官网给访客看，后台给内容团队用**：两端共用同一套变量与基础组件，但骨架按各自任务组织。
4. **中文优先的阅读质量**：正文、标题、标点与数字排版按中文阅读习惯处理，可读性优先于造型。

## Accessibility & Inclusion

- WCAG AA：正文与背景对比度不低于 4.5:1；交互元素键盘可达，焦点环使用 `:focus-visible`；不以色/* 单独承载状态信息。
- 纯图标按钮必须有 `aria-label`，装饰性图标 `aria-hidden="true"`；图片必须有 `alt`。
- 尊重 `prefers-reduced-motion`；触控目标手机端不小于 44×44px。

## Open Decisions (待用户确认)

- 主要访客的购车阶段与最看重的一件事（首次了解品牌 / 比价 / 参数党 / 到店前确认）。
- 途越品牌是否已有既定品牌资产（logo、真实车图、品牌色、口号）必须保留。
- 官网的最终转化目标（当前一期不含留资，是「去比价/用 AI 选车/查到店路线」中的哪一个优先）。
