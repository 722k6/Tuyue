# Sprint4 周子涵任务总结

| 项 | 内容 |
| --- | --- |
| 迭代 | Sprint4（2026/11/24 ~ 2026/12/05，评审 2026/12/08） |
| 成员 | 周子涵 |
| 任务总数 | 5 条（开发 3 条 + 测试 2 条），合计 12h |
| 已完成 | 4 条 |
| 未完成 | 1 条（US-ACT-01 测试覆盖，阻塞于上游开发） |
| 代码基线 | main `ca8e28e` |
| 统计时间 | 2026-12-08 |

## 一、任务清单

| 任务书行号 | 用户故事 | 任务 | 类型 | 工作量 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 6 | US-AI-02 推荐理由展示（P1） | 推荐接口增加 reasons 字段（动力/油耗/空间/价格），前台卡片以标签展示，缺字段占位 | 开发 | 3h | Done |
| 18 | US-DLR-01 经销商查找（P2） | 前台经销商列表 + 城市/品牌筛选，地图打点、一键拨号，无坐标降级为地址文本 | 开发 | 3h | Done |
| 22 | US-ADM-50 数据看板（P2） | 访问量（PV/UV）、热门车型 Top10、AI 使用量，支持时间范围筛选 | 开发 | 4h | Done |
| 25 | US-ACT-01 近期活动查看（P3） | 测试覆盖：分组正确 / 已结束隐藏按钮 / 详情 404 | 测试 | 1h | **TODO（阻塞）** |
| 29 | US-ADM-13 车型排序/推荐调整（P4） | 测试覆盖：排序生效 / 推荐位开关 / 并发编辑冲突提示 | 测试 | 1h | Done |

## 二、开发交付

### US-AI-02 推荐理由展示（PR #46，已合并）

- 后端 `apps/api/src/ai/recommend-reasons.ts`：把推荐结果按动力、油耗、空间、价格四个维度展开为可读理由，缺维度时返回占位说明而不是空串
- 前台 `apps/web/src/features/ai/AiReasonTags.vue`、`AiRecommendCard.vue`、`AiRecommendPage.vue`：标签形式渲染理由，长文本换行、移动端自适应
- 测试：`apps/api/test/ai-recommend-reasons.spec.ts`、`e2e/web/ai-recommend.spec.ts`

### US-DLR-01 经销商查找（PR #39，已合并）

- 前台 `DealerListPage.vue` + `features/dealer/`（`dealer.store`、`dealer.api`、`map/`）：城市与品牌筛选可叠加，有坐标走地图打点、无坐标降级为地址文本，电话走 `tel:` 链接
- 后端 `apps/api/src/dealers/dealer-filter.ts`、`dealer.controller.ts`：筛选在服务端完成，避免前端全量拉取
- 测试：`apps/api/test/dealer.spec.ts`、`apps/web/test/dealer.store.spec.ts`、`e2e/web/dealers.spec.ts`

### US-ADM-50 数据看板（PR #39，已合并）

- 后台 `apps/admin/src/pages/DashboardPage.vue`、`features/dashboard/`（`TrendChart.vue`、`dashboard.store.ts`、`dashboard.api.ts`）
- 后端 `apps/api/src/analytics/dashboard-service.ts`：PV/UV、热门车型 Top10、AI 使用量按时间区间聚合
- 测试：`apps/admin/test/dashboard.store.spec.ts`、`e2e/admin/dashboard.spec.ts`

## 三、测试交付

### US-ADM-13 车型排序与推荐位（Done）

| 项 | 内容 |
| --- | --- |
| 用例文档 | `docs/quality/test-cases/US-ADM-13-车型排序与推荐位.md`（7 条用例 + 脚本映射） |
| 测试报告 | `docs/quality/test-cases/测试报告-周子涵-US-ADM-13.xlsx`（8 条用例全部通过，BugID 空） |
| 自动化 | `e2e/admin/car-ranking.spec.ts`、`e2e/web/car-ranking.spec.ts`、`apps/api/test/cars-admin.spec.ts` |

执行记录（2026-12-08，基线 `main ca8e28e`）：

- `pnpm test apps/api/test/cars-admin.spec.ts`：15 passed（含 ranking 4 条）
- `pnpm test:e2e e2e/admin/car-ranking.spec.ts e2e/web/car-ranking.spec.ts`：4 passed
- 全量回归：`pnpm test` 298 passed / 48 files，`pnpm test:e2e` 68 passed，`pnpm lint`、`pnpm typecheck` 通过

用例覆盖点：列表按权重升序返回、表头点击重排、推荐位开关即时保存与恢复、权重与推荐位回显、并发编辑 409 冲突提示、过期版本号 `CAR_EDIT_CONFLICT`、非法权重 `CAR_RANKING_INVALID` 与越权 403、前台推荐车型置顶并显示角标。

测试期间发现的缺陷：后台改排序 / 参数 / 图片会把已下架车型改回「已上架」（`carRepository.upsert` 整条覆盖）。已按 Sprint4 起的新规登记为 Issue #55，修复随 PR #54 合入，Issue 已关闭。

### US-ACT-01 近期活动查看（TODO，阻塞）

- 依赖任务书第 24 行（汤毅威）：前台活动列表分组与详情页尚未合入 main，前台没有可测对象
- 用例与脚本已准备好，待在开发合入后随复测一并提测，同时补本故事的测试报告
- 届时需要验证：列表分组正确、已结束活动隐藏报名入口、不存在或未发布的活动详情返回 404

## 四、遗留与依赖

1. **US-ACT-01 是本 Sprint 唯一未结项的任务**，卡在汤毅威的开发任务（第 24 行，仍为 TODO）；他合入后需要重跑 e2e 并出报告，状态才能改为 Done。
2. 任务书第 25 行状态已回退为 TODO，并在备注写明阻塞原因，避免评审时被误读为已完成。
3. Sprint4 起缺陷统一走 GitHub Issue，不再编 `BUG-*` 编号；本 Sprint 涉及周子涵测试线的缺陷为 Issue #55（已关闭）。

## 五、交付物清单

| 文件 | 说明 |
| --- | --- |
| `docs/quality/test-cases/测试报告-周子涵-US-ADM-13.xlsx` | US-ADM-13 执行报告，8 条用例全通过 |
| `docs/quality/test-cases/US-ADM-13-车型排序与推荐位.md` | 用例设计与脚本映射（已在 main） |
| `docs/Sprint4团队分工任务书.xlsx` | 第 25 / 29 行状态与备注 |
| `docs/quality/Sprint4-周子涵-任务总结.md` | 本文档 |
