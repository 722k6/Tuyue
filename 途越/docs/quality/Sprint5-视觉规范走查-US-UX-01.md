# Sprint5 视觉规范走查报告 — US-UX-01

| 项 | 内容 |
| --- | --- |
| 用户故事 | US-UX-01 设计规范与基础组件开发（P1，任务书第 4 行「视觉规范走查」，工作量 1h） |
| 被验收对象 | 提交 `db19b7b` `feat: 建立全站设计变量与基础组件（US-UX-01）`，已合入 main（当前 `2fabbed`） |
| 开发者 | 周子涵 |
| 走查人 | 唐轩 |
| 走查日期 | 2026-12-14 |
| 走查方式 | 规范文档 vs tokens/基础组件逐项核对 + `/design-system` 实机走查（1440 / 375 截图、计算样式采集、键盘焦点）+ 全站落地扫描 + 自动化回归 + 门禁复核 |
| 结论 | **通过**。设计变量、基础组件、示例页、可访问性与响应式均达标；另有 2 处「文档与 tokens 不一致」的低级别问题，以及全站既有页面尚未完全落地 tokens 的存量偏差（不属规范本身缺陷，转后续任务跟踪） |

---

## 一、走查判据

| 来源 | 判据 |
| --- | --- |
| 任务书 US-UX-01 | 全站使用统一的视觉规范（配色/字体/间距/圆角/阴影）与基础组件 |
| `docs/design/设计规范.md` | tokens 为唯一变量源；4 个基础组件（AppButton / AppCard / AppTag / SectionHeading）；提供示例页；440 行规范含禁用事项与评审清单 |
| 规范第 12 节「落地要求」 | 变量只在 `packages/ui/src/tokens.css` 定义；页面只通过 `var(--*)` 引用；禁止硬编码色值/字号 |
| 规范第 11 节「响应式」 | 断点 640 / 900 / 1024；375px 无横向滚动 |
| 规范第 10 节「可访问性」 | 可见焦点环；语义化标题层级 |

---

## 二、tokens 唯一源核对

### 2.1 变量文件与引入顺序

| 检查项 | 结果 |
| --- | --- |
| 变量只在 `packages/ui/src/tokens.css` 定义 | 通过：`tokens.spec.ts` 断言 `tokens.css` 仅一处 `:root` |
| Web 引入顺序 | 通过：`apps/web/src/main.ts` 为 `tokens.css → base.css → ./style.css` |
| Admin 引入顺序 | 通过：`apps/admin/src/main.ts` 为 `element-plus/dist/index.css → tokens.css → base.css → element-theme.css → ./style.css` |
| 基础样式与 Element Plus 主题 | 通过：`base.css` 全局 reset 与焦点样式、`element-theme.css` 把 EP 主色映射到 `--color-brand` |
| 运行时注入 | 通过：`/design-system` 页面计算样式可读到全部采样变量 |

### 2.2 关键变量实测值（1440px 实机计算样式）

| 变量 | 实测值 | 规范/预期 | 结论 |
| --- | --- | --- | --- |
| `--color-brand-600` | `#2457a7` | 主品牌蓝 | 通过 |
| `--color-ink` | `#17202a` | 正文色 | 通过 |
| `--color-surface-sunken` | `#f4f6f8` | 页面底色 | 通过 |
| `--color-line-soft` | `#eef2f7` | 规范文档写 `#eef1f5` | **文档不一致（见 2.3）** |
| `--text-2xl` | `28px` | 字号阶梯 | 通过 |
| `--space-4` | `16px` | 4px 栅格 | 通过 |
| `--radius-lg` | `18px` | 圆角档位 | 通过 |
| `--shadow-md` | `0 8px 24px rgb(23 32 42 / 8%)` | 阴影档位 | 通过 |
| `--duration-fast` | `120ms` | 动效时长 | 通过 |
| `--container-max` | `1120px` | 内容最大宽度 | 通过 |
| `body` 字体 | `14px`，`Inter, "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif` | 规范字体栈 | 通过 |
| `body` 背景 / 文字色 | `rgb(244, 246, 248)` / `rgb(23, 32, 42)` | `--color-surface-sunken` / `--color-ink` | 通过 |

### 2.3 文档与 tokens 不一致（建议补文档）

| 编号 | 位置 | 现象 | 建议 | 级别 |
| --- | --- | --- | --- | --- |
| D-01 | `docs/design/设计规范.md:83` | `--color-line-soft` 文档写 `#eef1f5`，`tokens.css` 实际为 `var(--color-neutral-150)` = `#eef2f7` | 以 tokens 为准把文档改为 `#eef2f7` | S4 |
| D-02 | `docs/design/设计规范.md` 颜色/间距表 | tokens 中存在的 `--color-brand-300/500/800`、`--space-9: 80px` 未列入文档表格 | 补进文档变量表，或在规范注释中说明其为扩展档位 | S4 |

---

## 三、基础组件与示例页核对

`/design-system`（`apps/web/src/pages/DesignSystemPage.vue`，路由 `router.ts:29`）实机渲染结果：

| 区块 | 实测内容 | 结论 |
| --- | --- | --- |
| 页面标题 | h1 唯一（「途越设计规范」），共 8 个 `.ds__block` 区块 | 通过 |
| COLOR | 25 个 `.ds__swatch` 色块（品牌/中性/状态色梯度） | 通过 |
| TYPOGRAPHY | 10 行字号样例，从正文到 44px 展示标题 | 通过 |
| SPACING | 8 行间距条 | 通过 |
| SHAPE | 圆角与阴影样例（radius-sm/md/lg、shadow sm/md/lg、focus） | 通过 |
| BUTTON | 5 个变体：primary / secondary / ghost / danger / link，默认高度 36px、圆角 8px | 通过 |
| 尺寸与状态 | sm 30px / md 36px / lg 44px；禁用、loading（提交中/保存中/删除中）三态均渲染 | 通过 |
| TAG | 25 个标签样例，覆盖 tone 与 variant 组合 | 通过 |
| CARD | 4 张卡片（默认/悬停/阴影/斑马等样式） | 通过 |
| SECTION HEADING | 9 个样例（左对齐、居中、带操作位） | 通过 |

补充：

- `packages/ui/test` 共 5 个测试文件 21 条用例全部通过（`tokens.spec.ts` 校验变量存在性与引入顺序、`components.spec.ts` 校验 4 个组件渲染）。
- 示例页中的 `AppButton` 等组件来自 `@tuyue/ui` 导出，无本地重复实现。

---

## 四、可访问性与响应式

| 检查项 | 实测 | 结论 |
| --- | --- | --- |
| 键盘焦点环 | 首次 Tab 焦点落在「跳到主要内容」skip link，`outline: solid 2px`，可见 | 通过 |
| 标题层级 | 页面仅 1 个 `h1`，区块标题由 `SectionHeading` 渲染 `h2` | 通过 |
| 375px 横向滚动 | `scrollWidth 375 = clientWidth 375`，溢出 0 | 通过 |
| 卡片/按钮在 375px 下换行堆叠 | 截图确认无截断、无挤压 | 通过 |
| 控制台错误 | 仅 `/favicon.ico` 404（见 D-03） | 通过（附带发现） |

附带发现：

| 编号 | 现象 | 建议 | 级别 |
| --- | --- | --- | --- |
| D-03 | `apps/web/index.html` / `apps/admin/index.html` 均未声明 favicon，`apps/web/public` 下只有 `mock/`，访问任何页面控制台都会出现 `/favicon.ico 404` | 补一个 favicon（可复用品牌「途」字样）并在 index.html 引用 | S4 |

---

## 五、全站落地偏差（存量页面，不阻塞本规范验收）

规范本身（tokens + 4 组件 + 示例页）已就位，但既有业务页面是在规范之前写的，扫描 `apps/web/src` 与 `apps/admin/src`（排除 test）结果：

| 范围 | 硬编码色值（`#hex` / `rgb()`） | 硬编码 `font-size` px | 非 token `box-shadow` |
| --- | --- | --- | --- |
| `apps/web/src` | 184 处 / 21 个文件 | 115 处 | 9 处 |
| `apps/admin/src`（main） | 36 处 / 8 个文件 | 29 处 | — |

Web 侧集中在：

| 文件 | 色值处数 | 字号 px 处数 |
| --- | --- | --- |
| `pages/AiPage.vue` | 30 | — |
| `pages/ComparePage.vue` | 29 | 10 |
| `components/HomeHero.vue` | 28 | 9 |
| `features/compare/CompareBar.vue` | 16 | 8 |
| `features/compare/CompareToggle.vue` | 10 | — |
| `components/CarGallery.vue` | 9 | 4 |
| `pages/CarDetailPage.vue` | 3 | 15 |
| `pages/AiRecommendPage.vue` | 4 | 11 |
| `components/CarCard.vue` | 5 | 8 |
| `features/config/Configurator.vue` | 3 | 8 |
| `features/ai/AiRecommendCard.vue` | 7 | 7 |
| `components/SiteFooter.vue` | 8 | 5 |
| `components/ParameterTable.vue` | — | 5 |

Admin 侧集中在 `layouts/CmsLayout.vue`（14）、`features/dashboard/TrendChart.vue`（8）、`pages/activities/ActivityPage.vue`（4）、`pages/CarPublishPage.vue`（3）等。

> 说明：首页（`HomeHero.vue` 等）的偏差在 `Sprint5-首页视觉走查-US-UX-02.md` 的 D-01~D-04 中已登记，属「规范与首页并行开发」的时序问题；
> Admin 侧由 US-UX-04（糜昊廷）在 `feature/ux-04-admin-visual` 分支收敛，进展见 `Sprint5-后台走查-US-UX-04.md`；
> Web 其余页面的收敛属 US-UX-03（唐轩）范围。本报告不把这些存量偏差计入 US-UX-01 结论。

---

## 六、自动化回归（本次新增）

新增 `e2e/web/design-system.spec.ts`，把示例页变成设计规范的回归门禁：

| 用例 | 断言 |
| --- | --- |
| 示例页渲染标题与全部规范区块 | h1、8 个区块、25 个色块、Tag/Card/SectionHeading 可见 |
| 基础组件按规范渲染尺寸与圆角 | primary 按钮 36px / 圆角 8px；sm 30px / md 36px / lg 44px |
| 关键 token 已注入到页面 | 7 项计算值逐一等于预期（`#2457a7`、圆角、容器宽度、body 底色等） |
| 键盘 Tab 可见焦点环 | `outline-style: solid`、`outline-width: 2px` |
| 375px 窄屏无横向滚动 | `scrollWidth - clientWidth <= 0` |

运行结果：**5 passed**（`corepack pnpm exec playwright test e2e/web/design-system.spec.ts --project=web`）。

---

## 七、门禁复核（2026-12-14，基于 main `2fabbed` + 本次新增文档与用例）

| 项 | 结果 |
| --- | --- |
| `pnpm lint` | 0 error / 0 warning |
| `pnpm --filter @tuyue/web typecheck` | 通过 |
| `pnpm test` | 336 passed / 1 expected fail |
| `packages/ui` 单测（根 vitest） | 5 files / 21 tests 通过 |
| `e2e/web/design-system.spec.ts` | 5 passed |

---

## 八、结论与后续动作

**结论：通过。** US-UX-01 交付物（tokens 唯一源、4 个基础组件、规范文档、`/design-system` 示例页）完整且实机验证一致，可访问性与响应式达标，并补齐了自动化回归用例。

| 序号 | 动作 | 责任 | 期限 |
| --- | --- | --- | --- |
| 1 | 修正规范文档 `--color-line-soft` 值并补齐 `--color-brand-300/500/800`、`--space-9` 说明（D-01/D-02） | 周子涵 | 12/16 |
| 2 | 补全 favicon 消除全站控制台 404（D-03） | 周子涵 / 前端 | 12/16 |
| 3 | Web 其余页面替换硬编码色值与字号（存量偏差，随 US-UX-03 收敛） | 唐轩（US-UX-03） | 12/17 |
| 4 | Admin 侧硬编码收敛（随 US-UX-04 收敛） | 糜昊廷（US-UX-04） | 12/17 |
| 5 | 评审前合并本分支（含 `design-system.spec.ts`）使其成为回归门禁 | 唐轩（建 PR）/ 评审人合并 | 12/16 |

---

## 九、证据

截图存于 `docs/quality/evidence/sprint5-ux01/`：

| 文件 | 内容 |
| --- | --- |
| `设计规范-1440-整页.png` | `/design-system` 1440px 整页：8 个区块、25 色块、字号/间距/圆角/阴影、按钮/标签/卡片/分区标题 |
| `设计规范-375-整页.png` | `/design-system` 375px 整页，无横向滚动 |
| `首页-1440-整页.png` | 首页应用设计变量后的整页效果（真实页面落地抽检） |
| `活动列表-1440-整页.png` | 活动列表应用设计变量后的整页效果（真实页面落地抽检） |
