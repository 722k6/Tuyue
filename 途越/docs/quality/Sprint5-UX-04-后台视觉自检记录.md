# Sprint5 US-UX-04 后台视觉与体验升级 — 自检记录

- 负责人：糜昊廷
- 分支：`feature/ux-04-admin-visual`（基于 `origin/main`
  `d3e8e1d`，含 US-UX-01 设计系统）
- 日期：2026-12-14

## 范围

| 项 | 内容 | 文件 |
| --- | --- | --- |
| 导航分组 | 概览 / 内容管理 / 门店 / 系统 四组，角色显隐保留 | `layouts/nav.ts`、`layouts/CmsLayout.vue`、`main.ts` |
| 工作台 | 数据看板顶部增加按角色过滤的快捷入口卡 | `features/dashboard/quick-actions.ts`、`pages/DashboardPage.vue` |
| 表单规范 | label 宽度统一 96px、必填星号、弹窗按钮右对齐 | 活动 / 管理员 / 配置 / 门店四页、`style.css` |
| 色值走查 | 后台页面硬编码色值替换为 `@tuyue/ui` 设计变量 | 6 个页面文件 |

未改动业务逻辑、接口调用、校验规则、路由守卫。

## 角色可见性矩阵

| 角色 | 菜单 | 快捷入口 |
| --- | --- | --- |
| 内容编辑 EDITOR | 概览、内容管理（车型/上下架/活动）、门店 | 新增车型、车型上下架、活动管理（3 项） |
| 内容审核 REVIEWER | 编辑全部 + 内容审核 | 编辑全部 + 内容审核（4 项） |
| 超级管理员 SUPER_ADMIN | 全部 8 项（含系统组） | 4 项 |

由 `apps/admin/test/nav.spec.ts`（4 例）与
`apps/admin/test/quick-actions.spec.ts`（3 例）钉住。

## 验证命令与结果（2026-12-14）

- `pnpm lint` → 通过
- `pnpm typecheck` → web / admin / api 全部 Done
- `pnpm test` → 56 个测试文件、334 个用例全部通过
- `pnpm exec playwright test e2e/admin` → 28 passed

另用临时 Playwright 用例人工核验：编辑角色快捷入口 3 个、
超管 4 个且「内容审核」可跳转 `/reviews`、窄屏 420px 抽屉正常。

## 遗留

- 按 Sprint5 任务书，后台走查由唐轩执行；本记录作为开发侧自检，
  走查结论以评审意见为准。
- `TrendChart.vue` 的图表色值与设计变量同值（`#59d3c4` = `--color-accent`、
  `#1f2937` = `--color-ink`），本次未改动，后续统一图表配色时再替换。
