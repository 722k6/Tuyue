# Sprint5 后台走查报告 — US-UX-04

| 项 | 内容 |
| --- | --- |
| 用户故事 | US-UX-04 后台视觉与体验升级（P2，任务书第 10 行「后台走查」，工作量 1h） |
| 被验收对象 | 分支 `feature/ux-04-admin-visual`（HEAD `ee18bf1`，基线 `d3e8e1d`，**无 PR**，落后 main 18 个提交） |
| 开发者 | 糜昊廷 |
| 走查人 | 唐轩 |
| 走查日期 | 2026-12-14 |
| 走查方式 | 临时切到该分支起 api + admin 实机走查（超管 / 编辑 / 审核三种角色、1440 与 375 两档、表单弹窗与窄屏抽屉）+ 代码审阅 + 分支门禁复核 |
| 结论 | **有条件通过**。分支内容本身（导航分组、工作台快捷入口、表单规范、窄屏抽屉、视觉变量替换）均达标；但分支尚未合并、没有 PR、基线落后 main 18 个提交，需 rebase 到最新 main 后复测并补 PR；另有 4 项偏差需处理（见第五节） |

---

## 一、走查判据

| 来源 | 判据 |
| --- | --- |
| 任务书 US-UX-04 | 后台有统一导航、工作台与规范表单，管理员可高效、低出错地完成维护 |
| US-UX-01 设计规范 | 颜色/字号/圆角/阴影只从 tokens 取值；基础组件与表单规范统一 |
| 后台已有约束 | 角色权限（US-SYS-02：编辑 / 审核 / 超管可见范围不同）；窄屏 ≤900px 侧栏收成抽屉；375px 无横向滚动 |
| 工程门禁 | lint / typecheck / 单测 / admin e2e 全部通过 |

---

## 二、分支状态（重要）

| 项 | 实际情况 |
| --- | --- |
| 分支 | `feature/ux-04-admin-visual`，HEAD `ee18bf1`（`docs: 移除测试报告（按用户要求）`） |
| 相对基线改动 | 16 个文件，+679 / -57：6 个功能提交 + 计划/设计文档 |
| PR | **无**（GitHub 上该分支没有任何 PR） |
| 与 main 关系 | 基线 `d3e8e1d`，**落后 main 18 个提交** |
| 任务书状态 | 任务书第 9 行（糜昊廷开发）仍为 TODO，第 10 行（后台走查）原为 TODO，本报告提交后已回填 |

改动清单摘要：

- 新增 `apps/admin/src/layouts/nav.ts`：`buildNavGroups(role)` 按角色生成「概览 / 内容管理 / 门店 / 系统」四组导航；
- `layouts/CmsLayout.vue`：改用 `el-menu-item-group` 渲染分组菜单，颜色替换为 tokens，窄屏抽屉阴影改为 `var(--shadow-lg)`；
- 新增 `features/dashboard/quick-actions.ts` + `pages/DashboardPage.vue` 工作台「快捷入口」卡片；
- `pages/activities/ActivityPage.vue`、`pages/admins/AdminUsersPage.vue`、`pages/configs/ConfigsPage.vue`、`pages/dealers/DealersPage.vue`：表单 `label-width` 90 → 96px、补 `required` 标记；
- `apps/admin/src/style.css`：`.el-dialog__footer` 改为右对齐 `justify-content: flex-end; gap: var(--space-2)`；
- 颜色替换：`CarPublishPage.vue`、`DashboardPage.vue`、`ActivityPage.vue`、`AdminUsersPage.vue`、`CarImagesDrawer.vue`、`ConfigsPage.vue`；
- 新增单测 `apps/admin/test/nav.spec.ts`（4 条）、`apps/admin/test/quick-actions.spec.ts`（2 条）；
- 文档：`docs/superpowers/plans/2026-12-14-us-ux-04-admin-visual-upgrade.md`、`docs/superpowers/specs/2026-12-14-admin-visual-upgrade-design.md`。

---

## 三、实机走查结果

走查环境：api `http://127.0.0.1:3000`，admin dev（分支代码）`http://localhost:5174`，三个账号分别为 `admin`（super_admin）、`editor`（editor）、`reviewer`（reviewer）。

### 3.1 导航分组与角色可见性

| 角色 | 实测导航分组 | 实测菜单项 | 越权/直达验证 | 结论 |
| --- | --- | --- | --- | --- |
| 超级管理员 | 概览 / 内容管理 / 门店 / 系统（4 组） | 数据看板、车型管理、车型上下架、内容审核、活动管理、门店维护、配置项维护、管理员（8 项） | — | 通过 |
| 编辑 | 概览 / 内容管理 / 门店（3 组） | 数据看板、车型管理、车型上下架、活动管理、门店维护（5 项，无内容审核/配置项/管理员） | 直接访问 `/reviews` 被路由守卫重定向到 `/dashboard` | 通过 |
| 审核 | 概览 / 内容管理 / 门店（3 组） | 数据看板、车型管理、车型上下架、内容审核、活动管理、门店维护（6 项） | 直接访问 `/reviews` 可达 | 通过 |

- 侧栏激活项颜色 `rgb(36, 87, 167)`（= `--color-brand-600`），页面背景 `rgb(244, 246, 248)`（= `--color-surface-sunken`），tokens 生效。

### 3.2 工作台快捷入口

| 角色 | 快捷入口（实测 label → 链接） |
| --- | --- |
| 超级管理员 | 新增车型 → `/cars`、车型上下架 → `/cars/publish`、内容审核 → `/reviews`、活动管理 → `/activities`（4 个） |
| 审核 | 新增车型、车型上下架、内容审核、活动管理（4 个） |
| 编辑 | 新增车型、车型上下架、活动管理（3 个，不含内容审核） |

角色差异与导航一致；卡片链接为 `RouterLink`（`<a href>`），无整卡点击脚本。

### 3.3 表单与弹窗（1440px）

| 页面 / 弹窗 | 标题与宽度 | 表单项数 | 标签实测宽度 | 必填星号项 | 底栏实测 |
| --- | --- | --- | --- | --- | --- |
| 活动管理 · 新建活动 | 560px | 7 | 全部 96px | 活动名称/封面图/开始时间/结束时间/活动正文（5 项） | 右对齐，gap 8px |
| 配置项维护 · 新增配置项 | 520px | 5 | 全部 96px | 类型/名称/价格（元）（3 项） | 右对齐，gap 8px |
| 管理员 · 新建管理员账号 | 460px | 4 | 全部 96px | 登录账号/初始密码/角色（3 项） | 右对齐，gap 8px |
| 门店维护 · 新增门店 | 560px | 8 | 全部 96px | 门店名/城市/品牌/地址/经度/纬度（6 项） | 右对齐，gap 8px |

> 注：弹窗底栏 `justify-content` 在 Chrome 计算样式中显示为 `flow-end`（等价于 `flex-end`），与 `style.css` 声明一致。

### 3.4 窄屏（375px）

| 页面 | 横向溢出（scrollWidth - clientWidth） |
| --- | --- |
| `/dashboard` | 0 |
| `/cars` | 0 |
| `/activities` | 0 |
| `/dealers` | 0 |
| `/configs` | 0 |
| `/admins` | 0 |
| `/reviews` | 0 |

侧栏抽屉实测（`/dashboard`，点击顶栏「菜单」后）：

- 抽屉 `transform: matrix(1, 0, 0, 1, 0, 0)`（已滑出），`box-shadow: rgba(23, 32, 42, 0.12) 0 18px 40px` = `var(--shadow-lg)`；
- 遮罩背景 `rgba(16, 26, 36, 0.4)`（**硬编码，见 D-03**）；
- 抽屉内第一组标题「概览」正常渲染。

---

## 四、分支门禁复核（2026-12-14，HEAD `ee18bf1`）

| 项 | 结果 |
| --- | --- |
| `pnpm --filter @tuyue/admin typecheck` | 通过 |
| `pnpm lint` | 0 error / 0 warning |
| 根 vitest 配置运行 admin 单测（`pnpm exec vitest run apps/admin/test`） | 9 files / **37 passed**（含新增 nav 4 条、quick-actions 2 条） |
| admin e2e（`playwright test --project=admin`） | **28 passed**（登录/守卫/布局抽屉/看板/配置/门店/上下架等） |

说明：在 `apps/admin` 目录直接跑 `pnpm --filter @tuyue/admin test`（`vitest run`）会报 `localStorage is not defined`，原因是该分支的包内脚本没有走根 `vitest.config.ts` 的 dom 项目配置；**在 main 上同样如此，属既有工具链问题，不是本分支引入的回归**，建议统一改用根配置运行。

---

## 五、偏差与缺陷

| 编号 | 位置 | 现象 | 规范/契约要求 | 建议 | 级别 |
| --- | --- | --- | --- | --- | --- |
| D-01 | `apps/admin/src/features/dashboard/TrendChart.vue` | 仍有 8 处硬编码色值未替换（如 `#59d3c4` UV 虚线、`#1f2937` 文字、rgba 白色等） | 颜色只从 tokens 取值（US-UX-01） | UV 线可用 `--color-accent`，坐标轴/文字用 `--color-ink-muted`，网格线用 `--color-line-soft`/`--color-line` | S3 |
| D-02 | `apps/admin/src/pages/dealers/DealersPage.vue` | 经纬度被加了 `required` 必填星号，但契约允许坐标为空、种子门店中确有「未录入坐标」（8 家门店中第 4 行）；点「编辑」时 `openEdit` 用 `?? 0` 把空坐标回填成 `0.000000, 0.000000`，保存时又 `Number()` 强转 | 必填标记应与真实约束一致；空值不应被静默改成 0（0,0 是几内亚湾的真实坐标，会把门店标到海里） | 取消经纬度必填星号（或改成「经纬度要么都填、要么都空」的成对校验）；`openEdit` 保留 `null`，`save` 对空值提交 `null` 而不是 `0` | S2 |
| D-03 | `layouts/CmsLayout.vue:181`、`pages/DashboardPage.vue:287`、`pages/cars/CarImagesDrawer.vue` | 仍有 3 处硬编码颜色：抽屉遮罩 `rgb(16 26 36 / 40%)`、KPI 上升色块 `rgb(36 87 167 / 8%)`、图片抽屉遮罩 `rgb(0 0 0 / 45%)` | 颜色只从 tokens 取值 | 遮罩可用 `--color-scrim`（如无则在 tokens 补一档），KPI 色块可用 `color-mix(in srgb, var(--color-brand) 8%, transparent)` 或补 `--color-brand-track` 变量 | S3 |
| D-04 | `apps/admin/src` 共 11 个文件 | 仍有 29 处 `font-size: Npx` 字面值（不在字号阶梯上），集中在 `ReviewPage.vue`(5)、`CmsLayout.vue`(4)、`CarsPage.vue` / `CarImagesDrawer.vue` / `CarParametersDrawer.vue` / `TrendChart.vue`(各 3) 等 | 字号只选阶梯档位 | 随 `--text-xs/sm/base/md` 归位；与 D-01/D-03 一起作为 branch 收尾 | S4 |

**D-02 实测证据**：在 `/dealers` 列表第 4 行（坐标列显示「未录入坐标」）点击「编辑」，弹窗中经度、纬度两个 `el-input-number` 的值为 `0.000000`、`0.000000`，且标签带红色必填星号。该行为在分支新增 `required` 之前已存在 `?? 0` 回填逻辑，但本次加星号后「必填」与「允许为空」的语义冲突被放大，故一并提出。

**未纳入缺陷的观察**：

- `ActivityPage.vue` 的表单分组分隔线「首页 banner」以及条件渲染的 banner 字段（banner 图片 / 跳转链接 / 轮播顺序）布局正常，非缺陷。
- 分支落后 main 18 个提交（main 已合入 Sprint4 的部分内容与项目文档），合并时可能产生冲突，属于流程问题见第六节。

---

## 六、结论与后续动作

**结论：有条件通过。** 分支代码本身实现了 US-UX-04 要求的统一导航、工作台快捷入口、规范表单（96px 标签 + 必填标注 + 弹窗底部按钮右对齐）、窄屏抽屉与大部分视觉变量替换，角色权限与既有功能无回归，门禁全部通过。

但该分支**尚未提 PR、未合并，且基线落后 main 18 个提交**，不能视为已交付；需由开发者完成下表动作后在最新 main 上复测，走查状态才能转为最终通过。

| 序号 | 动作 | 责任 | 期限 |
| --- | --- | --- | --- |
| 1 | 把 `feature/ux-04-admin-visual` rebase/merge 到最新 `origin/main`，解决可能冲突后重新跑 lint / typecheck / admin 单测 / admin e2e | 糜昊廷 | 12/15 |
| 2 | 在 GitHub 创建 PR（标题建议 `feat(admin): 后台导航分组、工作台快捷入口与规范表单（US-UX-04）`），并请周子涵/唐轩评审 | 糜昊廷 | 12/15 |
| 3 | 修复 D-02：经纬度必填语义与空值回填 0 的问题 | 糜昊廷 | 12/16 |
| 4 | 清理 D-01/D-03/D-04 残留硬编码色值与字号 | 糜昊廷 | 12/17 |
| 5 | 合并后由唐轩在最新 main 上复跑后台走查（含 375px 与三角色）并更新本报告结论与任务书第 10 行 | 唐轩 | 合并后 1 日内 |

> 缺陷是否单独立 Issue 由团队决定；建议至少为 D-02 建一条 S2 Issue 跟踪（当前环境无 `gh` CLI，由 GitHub 网页创建，建议标题：`[US-UX-04] 门店经纬度必填标记与空坐标回填 0 不一致`）。

---

## 七、证据

截图存于 `docs/quality/evidence/sprint5-ux04/`：

| 文件 | 内容 |
| --- | --- |
| `工作台-超管-1440.png` | 超级管理员工作台：4 组导航、4 个快捷入口、KPI 与趋势图 |
| `工作台-编辑-1440.png` | 编辑工作台：无内容审核入口，仅 3 个快捷入口 |
| `活动管理-新建弹窗-超管.png` | 活动新建弹窗：96px 标签、必填星号、底栏右对齐 |
| `配置项维护-新增弹窗-超管.png` | 配置项新增弹窗 |
| `管理员-新建弹窗-超管.png` | 管理员新建弹窗 |
| `门店维护-新增弹窗-超管.png` | 门店新增弹窗（含经纬度必填星号 D-02） |
| `门店维护-编辑无坐标门店.png` | 编辑「未录入坐标」门店时经纬度被回填为 0.000000（D-02 证据） |
| `窄屏抽屉-超管-375.png` | 375px 窄屏抽屉展开状态（遮罩 + 阴影 + 分组标题） |
