# US-UX-01 视觉规范与基础组件 测试用例

| 项目     | 内容                                                                                      |
| -------- | ----------------------------------------------------------------------------------------- |
| 用户故事 | US-UX-01 设计规范与基础组件开发（全站统一视觉规范与基础组件）                             |
| 负责人   | 周子涵                                                                                    |
| 测试人   | 唐轩                                                                                      |
| 测试日期 | 2026-12-15                                                                                |
| 被测版本 | main `4181343`                                                                            |
| 故事状态 | 已合入 main，走查通过（D-01/D-02 已随 #76 修复；D-03 favicon 与存量页面硬编码为后续优化） |

## 前置条件

- 环境：api `:3000`、web `:5173`、admin `:5174` 均已启动（`corepack pnpm --filter ... dev`）
- 浏览器：桌面 1440×900、移动 375×812
- 数据：无额外要求，使用仓库种子数据
- 自动化：`packages/ui/test/tokens.spec.ts`、`packages/ui/test/components.spec.ts`、`e2e/web/design-system.spec.ts`

## 测试用例

| 用例编号 | 优先级 | 前置条件   | 操作步骤                                                                                                                                  | 预期结果                                                                                                                                                                                                    | 自动化脚本                                               | 执行结果 | 缺陷编号 |
| -------- | ------ | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | -------- | -------- |
| UX01-01  | P1     | 代码已拉取 | 1、检查 `packages/ui/src/tokens.css` 的 `:root` 定义<br>2、核对 web / admin 入口样式引入顺序<br>3、运行 `packages/ui/test/tokens.spec.ts` | 1、全站设计变量只在 `tokens.css` 定义一处 `:root`<br>2、web 按 `tokens.css → base.css → style.css`、admin 按 `element-plus → tokens.css → base.css → element-theme.css → style.css` 引入                    | `packages/ui/test/tokens.spec.ts`                        | 通过     |          |
| UX01-02  | P1     | web 已启动 | 1、打开 `/design-system`<br>2、读取根元素计算样式的关键变量与 body 背景色                                                                 | 1、`--color-brand-600=#2457a7`、`--color-ink=#17202a`、`--color-surface-sunken=#f4f6f8`<br>2、`--radius-lg=18px`、`--container-max=1120px`<br>3、body 背景为 `rgb(244, 246, 248)`，文字为 `rgb(23, 32, 42)` | `e2e/web/design-system.spec.ts`                          | 通过     |          |
| UX01-03  | P1     | 代码已拉取 | 1、对照 `docs/design/设计规范.md` 变量表与 `tokens.css`<br>2、核对 `--color-line-soft`、`--color-brand-300/500/800`、`--space-9`          | 1、`--color-line-soft` 文档为 `#eef2f7`，与 tokens 一致<br>2、品牌色 300/500/800 与 `--space-9` 均已列入文档变量表                                                                                          | 人工核对                                                 | 通过     |          |
| UX01-04  | P1     | 代码已拉取 | 1、确认 `@tuyue/ui` 导出的 4 个基础组件<br>2、运行 `packages/ui/test/components.spec.ts`                                                  | 1、导出 AppButton / AppCard / AppTag / SectionHeading<br>2、组件单测全部通过，无本地重复实现                                                                                                                | `packages/ui/test/components.spec.ts`                    | 通过     |          |
| UX01-05  | P1     | web 已启动 | 1、打开 `/design-system`<br>2、读取 primary 按钮高度与圆角<br>3、读取「尺寸 sm / md / lg」按钮高度                                        | 1、primary 按钮高度 36px、圆角 8px<br>2、sm 30px、md 36px、lg 44px                                                                                                                                          | `e2e/web/design-system.spec.ts`                          | 通过     |          |
| UX01-06  | P1     | web 已启动 | 1、打开 `/design-system`<br>2、统计规范区块与组件样例数量并查看渲染                                                                       | 1、共 8 个规范区块、25 个色块<br>2、25 个标签、4 张卡片、9 个分区标题样例均可见且不重叠                                                                                                                     | `e2e/web/design-system.spec.ts`                          | 通过     |          |
| UX01-07  | P2     | web 已启动 | 1、打开 `/design-system`<br>2、按一次 Tab 键，读取焦点元素 outline 样式                                                                   | 1、焦点落在「跳到主要内容」链接<br>2、`outline-style: solid`、`outline-width: 2px`，焦点环可见                                                                                                              | `e2e/web/design-system.spec.ts`                          | 通过     |          |
| UX01-08  | P2     | web 已启动 | 1、打开 `/design-system`<br>2、统计 h1 数量并查看区块标题标签层级                                                                         | 1、有且仅有 1 个 h1「途越设计规范」<br>2、区块标题由 SectionHeading 渲染为 h2                                                                                                                               | 人工走查                                                 | 通过     |          |
| UX01-09  | P1     | web 已启动 | 1、视口设为 375×812 打开 `/design-system`<br>2、读取页面 `scrollWidth - clientWidth`                                                      | 1、页面单列排布、卡片与按钮无截断<br>2、横向溢出 ≤ 0，无横向滚动条                                                                                                                                          | `e2e/web/design-system.spec.ts`                          | 通过     |          |
| UX01-10  | P2     | web 已启动 | 1、视口 1440×900 打开 `/`<br>2、打开 `/activities`<br>3、观察配色、卡片、标签与圆角样式                                                   | 1、两页配色、圆角、阴影均来自设计变量<br>2、无布局错位或样式丢失                                                                                                                                            | 人工走查（证据见 `docs/quality/evidence/sprint5-ux01/`） | 通过     |          |
| UX01-11  | P1     | 服务已启动 | 1、运行 `corepack pnpm exec playwright test e2e/web/design-system.spec.ts --project=web`<br>2、查看 5 条用例结果                          | 1、5 条用例全部通过<br>2、覆盖区块渲染、组件尺寸、token 注入、焦点环与 375px 溢出                                                                                                                           | `e2e/web/design-system.spec.ts`                          | 通过     |          |
| UX01-12  | P2     | 依赖已安装 | 1、运行 `eslint apps/web/src apps/admin/src --max-warnings=0`<br>2、运行 web / admin typecheck<br>3、运行根目录 `pnpm test`               | 1、lint 0 error / 0 warning，typecheck 通过<br>2、根 vitest 58 files / 350 passed / 1 expected fail（含 `packages/ui` 5 files / 24 tests）                                                                  | 手工执行                                                 | 通过     |          |

## 缺陷汇总

| 编号 | 关联用例 | 描述                                                                                     | 严重级 | 状态                                             |
| ---- | -------- | ---------------------------------------------------------------------------------------- | ------ | ------------------------------------------------ |
| #76  | UX01-03  | 规范文档 `--color-line-soft` 取值与 tokens 不一致，且漏列品牌色 300/500/800、`--space-9` | S4     | 已修复（PR #77，`b47baee`），2026-12-15 复验通过 |

> 走查附带发现 D-03（全站缺 favicon 导致 `/favicon.ico` 404）与存量页面硬编码色值/字号，不属本故事交付物缺陷，不阻塞验收；明细见 `docs/quality/Sprint5-视觉规范走查-US-UX-01.md` 第四、五节，暂未单独立 Issue。

## 执行结论

- 设计变量唯一源、4 个基础组件、规范文档与 `/design-system` 示例页均与规范一致，初查 D-01/D-02 修复后复验通过。
- 可访问性（键盘焦点环、标题层级）与响应式（375px 无横向溢出）达标。
- 新增 `e2e/web/design-system.spec.ts` 5 条回归用例全部通过；工程门禁全部通过。
- **通过验收**，可合入测试用例与回归门禁用例。

## 备注

- 走查报告：`docs/quality/Sprint5-视觉规范走查-US-UX-01.md`
- 证据截图：`docs/quality/evidence/sprint5-ux01/`（设计规范 1440/375、首页 1440、活动列表 1440）
- 表格版测试报告：`docs/quality/test-cases/测试报告-唐轩-US-UX-01.xlsx`
- 存量硬编码扫描口径：排除 test 与 `tokens.css`，统计 `#hex` / `rgb(a)()` 与 `font-size: Npx` 字面值；当前 web 110 处色值 / 49 处字号 / 5 处阴影，admin 11 处色值 / 31 处字号。
