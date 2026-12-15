# Sprint4 汤毅威任务总结

| 项 | 内容 |
| --- | --- |
| 迭代 | Sprint4（2026/11/24 ~ 2026/12/05，评审 2026/12/08） |
| 成员 | 汤毅威 |
| 任务总数 | 5 条（开发 2 条 + 测试 3 条），合计 11h |
| 已完成 | 5 条 |
| 未完成 | 0 条 |
| 代码基线 | main `54cc192` |
| 统计时间 | 2026-12-15 |

## 一、任务清单

行号同时对照《敏捷开发Sprint追踪表-Sprint4》与 `docs/Sprint4团队分工任务书.xlsx`（后者比前者少 1 行）。

| 追踪表行 | 任务书行 | 用户故事 | 任务 | 类型 | 工作量 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 15 | 14 | US-ADM-12 后台配置项维护（P2） | 配置项流程测试：增删改查 / 价格为空校验 / 前台生效验证 | 测试 | 1h | Done |
| 16 | 15 | US-CFG-01 前台选配与实时价格（P2） | 选配与实时价格开发 | 开发 | 6h | Done |
| 23 | 22 | US-ADM-50 数据看板（P2） | 看板流程测试：空数据占位 / 时间筛选 / 图表渲染 / 接口 10 万条内响应 <1s | 测试 | 1h | Done |
| 24 | 23 | US-ACT-01 近期活动查看（P3） | 活动列表与详情开发 | 开发 | 2h | Done |
| 31 | 30 | US-ADM-31 首页 banner 配置（P4） | Banner 流程测试：图片格式与大小校验 / 链接合法性 / 轮播顺序 / 移动端 | 测试 | 1h | Done |

## 二、开发交付

### US-CFG-01 前台选配与实时价格（PR #59，已合并）

- 分支 `feature/act01-cfg01-汤毅威`，合并提交 `65ec54c`、功能提交 `fbb6945`；上游依赖 US-ADM-12 由 PR #35 合入，提供免鉴权的 `GET /api/v1/configs`。
- 前台 `apps/web/src/features/config/Configurator.vue`、`config.store.ts`：颜色 / 配置包 / 选装勾选联动，实时合计、取消回滚。
- 报价 `POST /api/v1/configs/quote` 只认 `carId` + `optionIds`，按服务端实时价二次计算，忽略前端传入金额（防篡改）。
- 用例文档 `docs/quality/test-cases/US-CFG-01-前台选配与实时价格.md`（唐轩，9 条用例全通过，被测版本 `main 65ec54c`）；唐轩 PR #65 补齐 US-CFG-01 测试用例。
- 自动化：`apps/api/test/quote.spec.ts`（6）、`apps/web/test/config.store.spec.ts`（4）、`e2e/web/configurator.spec.ts`（2，含 390px 移动端）。

### US-ACT-01 近期活动查看（PR #59，已合并）

- 前台活动列表「进行中 / 已结束」分组、活动详情页、首页入口跳转，接口 `/v1/activities/:id`。
- 验收由周子涵 PR #61 补测并出报告：12 条用例（11 通过 / 1 不通过 → Issue #60），自动化 `e2e/web/activity-groups.spec.ts`；另有 `e2e/web/activities.spec.ts`（3 条）。
- 测试发现的 **Issue #60**「未开始的活动被展示为『进行中』并给出报名按钮」已由 PR #73 修复关闭：未开始活动独立归入「即将开始」分组，详情页不再提供可点击报名。
- 备注：PR #61 曾指出「任务书第 23 行开发仍是 TODO，评审前需本人回填」，本次已回填（见第四节）。

## 三、测试交付

三份报告按 `_模板.xlsx` 结构复制，用例写在「车型管理」sheet（模板需求列表中汤毅威归属该模块），格式沿用 `测试报告-周子涵-US-ACT-01.xlsx`：A 列纵向合并、`#BFBFBF` 细边框、C/E/F 换行左对齐顶对齐、D/G/H 居中顶对齐。

### US-ADM-12 配置项流程测试（Done）

| 项 | 内容 |
| --- | --- |
| 测试报告 | `docs/quality/test-cases/测试报告-汤毅威-US-ADM-12.xlsx`（12 条用例全部通过，BugID 空） |
| 上游开发 | PR #35（李昱彤）：`apps/api/src/admin-config.controller.ts` + `config-store.ts`、`ConfigsPage.vue` |
| 自动化 | `apps/api/test/admin-config.spec.ts`（11）、`packages/contracts/test/admin-config-dealer-validation.spec.ts`（14）、`e2e/admin/configs.spec.ts`（2）、`apps/web/test/config.store.spec.ts`（4） |

覆盖点：配置列表与按类型筛选、超管新增 / 修改 / 删除 / 404、编辑角色越权 403、价格为空与负价 / 非法类型 / 空名称校验、价格以元输入按分存储（`priceCents`）、前台免登录读配置、后台配置页 CRUD 全流程与角色拦截、价格修改后前台选配合计即时生效且服务端二次核算防篡改。

### US-ADM-50 看板流程测试（Done）

| 项 | 内容 |
| --- | --- |
| 测试报告 | `docs/quality/test-cases/测试报告-汤毅威-US-ADM-50.xlsx`（13 条用例全部通过，BugID 空） |
| 上游开发 | PR #39（周子涵）：`apps/api/src/analytics/dashboard-service.ts`、`DashboardPage.vue`、`features/dashboard/` |
| 自动化 | `e2e/admin/dashboard.spec.ts`（6）、`apps/api/test/analytics.spec.ts`（6）、`apps/admin/test/dashboard.store.spec.ts`（6） |

覆盖点：4 张 KPI 与热门车型列表、KPI 与接口返回一致、7/30/90d 切换重发 `range` 且趋势图点数 7→30→7、UV 与人均访问次数不重复 PV、环比缺基数显示「—」、趋势图悬停气泡与十字准线、请求失败时空态占位、非法 `range` 返回 `INVALID_RANGE`、上期窗口口径一致、埋点事件名必填、同一日期跨区间数值一致。

**性能验收点「接口 10 万条内响应 <1s」**：`buildDashboardMetrics` 按天生成趋势（复杂度 O(区间天数)），不扫描埋点表；实测 `GET /api/v1/analytics/dashboard?range=90d` 三次耗时 0.0299s / 0.0212s / 0.0067s，远低于 1s。当前为内存按天聚合的演示口径，将来接入真实埋点表后需补 10 万条量级压测。

### US-ADM-31 Banner 流程测试（Done）

| 项 | 内容 |
| --- | --- |
| 测试报告 | `docs/quality/test-cases/测试报告-汤毅威-US-ADM-31.xlsx`（8 条用例全部通过，BugID 空） |
| 上游开发 | PR #48（林涛）；种子轮播缺陷 Issue #81 已由 PR #84 修复关闭 |
| 自动化 | `packages/contracts/test/banner-validation.spec.ts`（2）、`apps/api/test/activity-banner.spec.ts`（3）、`e2e/web/home-banner.spec.ts`（2）、`e2e/web/home.spec.ts`（375px 窄屏） |

覆盖点：站内路径与 https 链接合法、`javascript:` 等非法链接与负顺序被拒、上首页要求图片 / 合法链接 / 非负整数顺序、前台只返回已发布 banner 且按 `bannerOrder` 升序、非图片格式与超过 5MB 上传被拒、首页品牌活动段轮播渲染与素材可访问、后台配置后按序展示并支持站内跳转、375px 窄屏无横向溢出。

## 四、验证与状态回填

基线 `main 54cc192`，2026-12-15 实测（测试执行时的检出为 `e3210ad`，仅文档类改动不影响下列测试结论）：

| 检查 | 结果 |
| --- | --- |
| `pnpm test`（9 个相关测试文件） | 9 files / **58 passed** |
| `pnpm exec playwright test`（6 个相关 spec，`--workers=1`） | **27 passed**（1.2m） |
| `?range=90d` 接口计时 | 0.0067s ~ 0.0299s（3 次） |
| 全量回归（此前 `main a7fc1f4`） | `pnpm lint` 0 warning、`typecheck`、`build`、`pnpm test` 59 files / 363 passed |

状态回填：

- 《敏捷开发Sprint追踪表-Sprint4(1).xlsx》（用户侧本地文件，不入库）：`E15 / E16 / E23 / E24 / E31` → `Done`，并在 `F15 / F23 / F31` 补上游 PR 与报告路径作为依据；`F16`、`F24` 原有备注保留，其余人的行与样式一律未动。
- `docs/Sprint4团队分工任务书.xlsx`：汤毅威 5 行（`F14 / F15 / F22 / F23 / F30`）已由仓库 **PR #88「Sprint4 任务书状态全部更新为 Done」** 统一回填 `Done`，本轮核对 28 行状态全部为 `Done`，故不再重复改动该二进制文件。PR #61 备注指出的「开发 TODO 却已验收」矛盾已随之消除。

## 五、遗留与依赖

1. 5 条任务全部结项；三条测试线本轮未发现新缺陷，报告 BugID 列留空。历史缺陷 #60、#81 均已修复关闭。
2. 看板「10 万条埋点量级压测」待接入真实埋点表后补做；当前实现按天聚合，实测响应远低于 1s。
3. 追踪表与任务书为两份独立文件，行号相差 1 行，后续同步状态需注意对应关系。

## 六、交付物清单

| 文件 | 说明 |
| --- | --- |
| `docs/quality/test-cases/测试报告-汤毅威-US-ADM-12.xlsx` | 配置项流程测试报告，12 条用例全通过 |
| `docs/quality/test-cases/测试报告-汤毅威-US-ADM-50.xlsx` | 看板流程测试报告，13 条用例全通过 |
| `docs/quality/test-cases/测试报告-汤毅威-US-ADM-31.xlsx` | Banner 流程测试报告，8 条用例全通过 |
| `docs/Sprint4团队分工任务书.xlsx` | 汤毅威 5 行状态已由 PR #88 统一回填 Done，本轮核对无 TODO / On going |
| `docs/quality/Sprint4-汤毅威-任务总结.md` | 本文档 |
