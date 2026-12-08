# US-ACT-01 近期活动查看 测试用例

| 项目     | 内容                                                  |
| -------- | ----------------------------------------------------- |
| 用户故事 | US-ACT-01 近期活动查看（P3）                          |
| 开发负责人 | 汤毅威（列表/详情主任务）、周子涵（本用例与自动化覆盖） |
| 测试人   | 周子涵                                                |
| 测试日期 | 2026-12-08                                            |
| 被测版本 | main 949f9a1 + 本分支活动补全改动                     |
| 故事状态 | 开发完成                                              |

## 前置条件

- 环境：`pnpm dev` 已启动（api :3000、web :5173）
- 账号：前台无需登录
- 接口：`GET /api/v1/activities`（列表）、`GET /api/v1/activities/:id`（详情）
- 种子数据：`packages/test-utils` 的 `mockActivities`，时间按当天偏移生成，四种形态固定可复现
  - `activity-001` 秋日探索季：进行中
  - `activity-002` 冬季试驾周：即将开始
  - `activity-003` 夏日回馈季：已结束
  - `activity-004` 内部筹备中活动：未发布草稿

## 测试用例

| 用例编号 | 优先级 | 前置条件 | 操作步骤 | 预期结果 | 自动化脚本 | 执行结果 | 缺陷编号 |
| -------- | ------ | -------- | -------- | -------- | ---------- | -------- | -------- |
| ACT01-01 | P0 | 已进入 `/activities` | 观察列表分组 | 分「进行中」「即将开始」两组，进行中在上；「秋日探索季」在进行中组，「冬季试驾周」在即将开始组 | `e2e/web/activities.spec.ts` | 通过 | |
| ACT01-02 | P0 | 同上 | 查列表是否出现已结束与未发布活动 | 都不出现：已结束由接口按到期下架过滤，未发布草稿任何入口不可见 | `e2e/web/activities.spec.ts`、`apps/api/test/activity-detail.spec.ts` | 通过 | |
| ACT01-03 | P1 | 同上 | 查看任一分组下的卡片 | 卡片含活动名、时间区间（`YYYY/MM/DD - YYYY/MM/DD`）、摘要、状态标签，且标题与「查看详情」都可点 | `e2e/web/activities.spec.ts` | 通过 | |
| ACT01-04 | P1 | 同上 | 点卡片「查看详情」 | 跳转 `/activities/:id`，标题与时间区间来自接口，进行中活动显示「我要报名」 | `e2e/web/activities.spec.ts` | 通过 | |
| ACT01-05 | P0 | 直接访问 `/activities/activity-003`（已结束） | 观察详情页底部 | 详情可打开，状态标签为「已结束」，报名入口被隐藏并替换成「报名入口已关闭」说明 | `e2e/web/activities.spec.ts` | 通过 | |
| ACT01-06 | P0 | 直接访问 `/activities/activity-not-exist` | 观察页面 | 落「活动不存在」占位页，提供「查看近期活动」按钮，不白屏、不抛未捕获错误 | `e2e/web/activities.spec.ts` | 通过 | |
| ACT01-07 | P0 | 直接访问 `/activities/activity-004`（未发布） | 观察页面 | 同样落「活动不存在」，草稿内容不泄露 | `e2e/web/activities.spec.ts`、`apps/api/test/activity-detail.spec.ts` | 通过 | |
| ACT01-08 | P1 | 接口层 | `GET /api/v1/activities/activity-not-exist` | 404，`error.code=ACTIVITY_NOT_FOUND` | `apps/api/test/activity-detail.spec.ts` | 通过 | |
| ACT01-09 | P1 | 接口层 | `GET /api/v1/activities` | 只返回已发布且未到期的活动，按开始时间倒序 | `apps/api/test/activity-detail.spec.ts`、`apps/api/test/api.e2e-spec.ts` | 通过 | |
| ACT01-10 | P2 | 只有已结束活动时 | 进入列表页 | 不渲染空分组标题，直接显示「近期暂无活动」占位 | `apps/web/test/activity.store.spec.ts` | 通过 | |
| ACT01-11 | P2 | 接口返回 503 | 进入详情页 | 落「加载失败」并使用错误态占位（可重试），不被当成「活动不存在」 | `apps/web/test/activity-detail.store.spec.ts` | 通过 | |

## 缺陷汇总

| 编号 | 关联用例 | 描述 | 严重级 | 状态 |
| ---- | -------- | ---- | ------ | ---- |
| ACT-D01 | ACT01-01/05/06 | 补测前缺口：前台无活动详情路由与详情接口，列表也未分组，「分组正确 / 已结束隐藏按钮 / 详情 404」三条验收点无法验证 | 中 | 已修复（本次补齐） |
| ACT-D02 | ACT01-02 | 补测前缺口：「已结束隐藏报名按钮」隐含要求已结束活动详情可访问，但列表接口的到期过滤被误用到详情，导致详情只能 404 | 中 | 已修复（详情接口放行已发布活动） |

## 备注

- 三条验收点分别由 ACT01-01（分组）、ACT01-05（已结束隐藏按钮）、ACT01-06/07/08（详情 404）覆盖，接口层与页面层各有一份断言。
- 报名的实际提交走线下门店，详情页「我要报名」当前跳转经销商页，因此不涉及报名数据落库，用例只校验入口的显隐。
- 种子数据的时间为相对偏移，避免「跑几个月后全部变成已结束」导致用例失效。
