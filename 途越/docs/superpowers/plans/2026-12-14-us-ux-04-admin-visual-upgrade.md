# US-UX-04 后台视觉与体验升级 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 后台导航分组、数据看板升级为工作台、表单规范统一，并对 8 个业务页做 tokens 走查修正。

**Architecture:** 用两个纯函数模块（`nav.ts`、`quick-actions.ts`）承载按角色的菜单/快捷入口决策并单测覆盖；`CmsLayout.vue` 与 `DashboardPage.vue` 只负责渲染。表单与颜色修正直接改现有页面，不新增抽象。

**Tech Stack:** Vue 3.5 + TypeScript、Element Plus 2.14.7、Pinia、Vue Router、Vitest、Playwright、`@tuyue/ui` tokens。

**Spec:** `docs/superpowers/specs/2026-12-14-admin-visual-upgrade-design.md`

## Global Constraints

- 总预算 5h；评审 2026-12-19；分支 `feature/ux-04-admin-visual`（已基于 `origin/main` 创建）。
- 所有颜色/间距/圆角必须用 `@tuyue/ui` 变量（`var(--color-*)`、`var(--space-*)`、`var(--radius-*)`、`var(--shadow-*)`），不得新增十六进制色值。
- 不改任何业务逻辑、接口调用、表单校验规则、路由守卫与角色判断语义。
- UI 文案保持中文；Element Plus 版本 2.14.7；`pnpm` 11。
- 验证命令：`pnpm vitest run <spec>`、`pnpm --filter @tuyue/admin typecheck`、`pnpm lint`、`pnpm exec playwright test e2e/admin`。
- 不新增路由；工作台复用 `/dashboard`。

## Review Focus

- EDITOR 登录时不得看到「内容审核 / 配置项维护 / 管理员」菜单和「内容审核」快捷入口——角色过滤错一处就是越权可见。
- REVIEWER 能看到「内容审核」但看不到系统组；SUPER_ADMIN 看到全部 8 项——两组测试分别钉住。
- 窄屏（≤900px）抽屉开合与点击菜单后自动关闭不能被菜单分组改坏——用 `e2e/admin/layout.spec.ts` 回归。
- 既有 E2E 依赖 `.cms-menu` 内文本和看板 h1/h2 标题——改模板后这些选择器必须仍命中。
- 弹窗表单在 460–560px 宽度下，label 宽度从 90px 改 96px 后不得挤压输入框或出现换行——`configs/dealers/activities` E2E 回归。

---

### Task 1: 导航分组（nav.ts + CmsLayout）

**Files:**
- Create: `apps/admin/src/layouts/nav.ts`
- Create: `apps/admin/test/nav.spec.ts`
- Modify: `apps/admin/src/layouts/CmsLayout.vue`
- Modify: `apps/admin/src/main.ts`

**Interfaces:**
- Consumes: `AdminRole`（`@tuyue/contracts`）、`getAdminRole()`（`../features/admin-session`）。
- Produces: `export interface NavItem { path: string; label: string }`、`export interface NavGroup { title: string; items: NavItem[] }`、`export function buildNavGroups(role: AdminRole | null): NavGroup[]`。

**分组数据（精确值，顺序不可变）：**
- `概览`：`/dashboard 数据看板`
- `内容管理`：`/cars 车型管理`、`/cars/publish 车型上下架`、（REVIEWER 或 SUPER_ADMIN 才有）`/reviews 内容审核`、`/activities 活动管理`
- `门店`：`/dealers 门店维护`
- `系统`（仅 SUPER_ADMIN）：`/configs 配置项维护`、`/admins 管理员`
- 角色为 `null` 时按 EDITOR 处理（无审核、无系统）。

- [ ] **Step 1: 写失败测试**

```ts
// apps/admin/test/nav.spec.ts
import { AdminRole } from '@tuyue/contracts';
import { describe, expect, it } from 'vitest';
import { buildNavGroups } from '../src/layouts/nav';

const pathsOf = (role: AdminRole | null) =>
  buildNavGroups(role).flatMap((group) => group.items.map((item) => item.path));

const EDITOR_PATHS = ['/dashboard', '/cars', '/cars/publish', '/activities', '/dealers'];

describe('buildNavGroups', () => {
  it('编辑角色：三组、无审核与系统菜单', () => {
    const groups = buildNavGroups(AdminRole.EDITOR);
    expect(groups.map((group) => group.title)).toEqual(['概览', '内容管理', '门店']);
    expect(pathsOf(AdminRole.EDITOR)).toEqual(EDITOR_PATHS);
  });

  it('审核角色增加内容审核，仍无系统菜单', () => {
    expect(pathsOf(AdminRole.REVIEWER)).toContain('/reviews');
    expect(pathsOf(AdminRole.REVIEWER)).not.toContain('/admins');
    expect(pathsOf(AdminRole.REVIEWER)).not.toContain('/configs');
  });

  it('超管看到全部 8 个菜单', () => {
    expect(pathsOf(AdminRole.SUPER_ADMIN)).toEqual([
      '/dashboard',
      '/cars',
      '/cars/publish',
      '/reviews',
      '/activities',
      '/dealers',
      '/configs',
      '/admins',
    ]);
    expect(buildNavGroups(AdminRole.SUPER_ADMIN).map((group) => group.title)).toEqual([
      '概览',
      '内容管理',
      '门店',
      '系统',
    ]);
  });

  it('无角色按最小权限处理', () => {
    expect(pathsOf(null)).toEqual(EDITOR_PATHS);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run apps/admin/test/nav.spec.ts`
Expected: FAIL，`Failed to resolve import "../src/layouts/nav"`。

- [ ] **Step 3: 实现 `apps/admin/src/layouts/nav.ts`**

按上面的分组数据实现 `buildNavGroups`；审核与系统项用 role 条件插入。

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm vitest run apps/admin/test/nav.spec.ts`
Expected: 4 passed。

- [ ] **Step 5: CmsLayout 接入分组并改用 tokens**

`CmsLayout.vue`：
- 用 `const navGroups = buildNavGroups(role)` 替换 8 个硬编码 `<el-menu-item>`，模板改为两层 `v-for` 的 `el-menu-item-group`（`title` 用分组标题，`el-menu-item` 用 `:index="item.path"`）；保留 `cms-menu` class、`router`、`:default-active="$route.path"`。
- 删除只为旧菜单存在的 `canReview`、`isSuperAdmin` 与不再使用的 `AdminRole` import（避免 lint 未使用报错）。
- 样式中的硬编码色值替换：`#fff→var(--color-surface)`、`#e5e7eb→var(--color-line)`、`#eef1f5→var(--color-line-soft)`、`#2457a7→var(--color-brand)`、`#1f2937→var(--color-ink)`、`#586474→var(--color-ink-muted)`、`#dfe6ee→var(--color-line-soft)`、`0 18px 40px rgb(16 26 36 / 18%)→var(--shadow-lg)`。

- [ ] **Step 6: 注册 `ElMenuItemGroup`**

`apps/admin/src/main.ts` 增加 `ElMenuItemGroup` 的 import 与 `globalComponents` 数组项。

- [ ] **Step 7: 类型检查并回归布局 E2E**

Run: `pnpm --filter @tuyue/admin typecheck && pnpm exec playwright test e2e/admin/layout.spec.ts`
Expected: typecheck 通过；2 passed（面包屑与窄屏抽屉）。

- [ ] **Step 8: Commit**

```bash
git add apps/admin/src/layouts/nav.ts apps/admin/test/nav.spec.ts apps/admin/src/layouts/CmsLayout.vue apps/admin/src/main.ts
git commit -m "feat(admin): 导航按角色分组（US-UX-04）"
```

### Task 2: 工作台快捷入口

**Files:**
- Create: `apps/admin/src/features/dashboard/quick-actions.ts`
- Create: `apps/admin/test/quick-actions.spec.ts`
- Modify: `apps/admin/src/pages/DashboardPage.vue`

**Interfaces:**
- Consumes: `AdminRole`、`getAdminRole()`（`../features/admin-session`）。
- Produces: `export interface QuickAction { label: string; description: string; to: string }`、`export function buildQuickActions(role: AdminRole | null): QuickAction[]`。

**精确值（顺序不可变）：**
- `新增车型` / `录入新车型与基础信息` / `/cars`
- `车型上下架` / `调整在售状态与推荐位` / `/cars/publish`
- `内容审核` / `处理待审核车型内容` / `/reviews`（仅 REVIEWER、SUPER_ADMIN）
- `活动管理` / `配置运营活动与首页轮播` / `/activities`

- [ ] **Step 1: 写失败测试**

```ts
// apps/admin/test/quick-actions.spec.ts
import { AdminRole } from '@tuyue/contracts';
import { describe, expect, it } from 'vitest';
import { buildQuickActions } from '../src/features/dashboard/quick-actions';

describe('buildQuickActions', () => {
  it('编辑角色没有内容审核入口', () => {
    expect(buildQuickActions(AdminRole.EDITOR).map((action) => action.label)).toEqual([
      '新增车型',
      '车型上下架',
      '活动管理',
    ]);
  });

  it('审核与超管有内容审核入口，共 4 项', () => {
    for (const role of [AdminRole.REVIEWER, AdminRole.SUPER_ADMIN]) {
      const actions = buildQuickActions(role);
      expect(actions.map((action) => action.label)).toEqual([
        '新增车型',
        '车型上下架',
        '内容审核',
        '活动管理',
      ]);
      expect(actions.find((action) => action.label === '内容审核')?.to).toBe('/reviews');
    }
  });

  it('无角色按最小权限处理', () => {
    expect(buildQuickActions(null).map((action) => action.to)).toEqual([
      '/cars',
      '/cars/publish',
      '/activities',
    ]);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run apps/admin/test/quick-actions.spec.ts`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现 `quick-actions.ts`**

按精确值实现，`内容审核` 仅在 REVIEWER / SUPER_ADMIN 时插入。

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm vitest run apps/admin/test/quick-actions.spec.ts`
Expected: 3 passed。

- [ ] **Step 5: DashboardPage 加工作台快捷入口**

- 顶部 `<script>`：`import { buildQuickActions } from '../features/dashboard/quick-actions'`、`import { getAdminRole } from '../features/admin-session'`，`const quickActions = buildQuickActions(getAdminRole())`。
- 模板：在看板 `<header>` 之后、告警条之前加 `<section class="workbench">`，内含 `<h2>快捷入口</h2>` 与 `RouterLink` 卡片网格（`v-for="action in quickActions"`，卡片显示 label 与 description）。放在加载/错误分支之外，保证任何状态都能进入功能页。
- 样式（scoped）：网格用 `grid-template-columns: repeat(auto-fit, minmax(180px, 1fr))`、`gap: var(--space-3)`；卡片背景 `var(--color-surface)`、边框 `1px solid var(--color-line)`、圆角 `var(--radius-md)`、内边距 `var(--space-4)`；悬停加 `var(--shadow-md)` 与 `border-color: var(--color-brand-line)`，过渡用 `var(--duration-fast) var(--ease-standard)`。
- 不改 KPI/趋势/热门车型结构与接口调用。

- [ ] **Step 6: 类型检查并回归看板 E2E**

Run: `pnpm --filter @tuyue/admin typecheck && pnpm exec playwright test e2e/admin/dashboard.spec.ts`
Expected: 通过；既有 h1「数据看板」、h2「热门车型」断言不受影响。

- [ ] **Step 7: 浏览器人工检查**

Run: `pnpm --filter @tuyue/admin dev`，分别用 editor 与 admin 账号登录：快捷入口数量分别为 3 与 4，点击逐项跳转正确，窄屏下卡片单列排列。

- [ ] **Step 8: Commit**

```bash
git add apps/admin/src/features/dashboard/quick-actions.ts apps/admin/test/quick-actions.spec.ts apps/admin/src/pages/DashboardPage.vue
git commit -m "feat(admin): 数据看板升级为工作台快捷入口（US-UX-04）"
```

### Task 3: 表单规范统一

**Files:**
- Modify: `apps/admin/src/pages/activities/ActivityPage.vue:239`
- Modify: `apps/admin/src/pages/admins/AdminUsersPage.vue:131`
- Modify: `apps/admin/src/pages/configs/ConfigsPage.vue:178`
- Modify: `apps/admin/src/pages/dealers/DealersPage.vue:194`
- Modify: `apps/admin/src/style.css`

**Interfaces:**
- Consumes: 无。
- Produces: 无（纯样式与模板属性）。

- [ ] **Step 1: 统一 label 宽度**

四个页面 `<el-form label-width="90px">` 全部改为 `label-width="96px"`（与 `CarFormDialog.vue` 一致）。

- [ ] **Step 2: 必填标识**

给下列 `el-form-item` 加 `required` 属性（只加星号，不改校验逻辑）：
- `ActivityPage.vue`：活动名称、封面图、开始时间、结束时间、活动正文（banner 相关为条件必填，不加）。
- `AdminUsersPage.vue`：登录账号、初始密码、角色（显示名称可选）。
- `ConfigsPage.vue`：类型、名称、价格（元）（排序可选）。
- `DealersPage.vue`：门店名、城市、品牌、地址、经度、纬度（电话、营业时间可选）。

- [ ] **Step 3: 弹窗底部按钮统一右对齐**

`apps/admin/src/style.css` 追加：

```css
.el-dialog__footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
}
```

- [ ] **Step 4: 类型检查并回归表单相关 E2E**

Run: `pnpm --filter @tuyue/admin typecheck && pnpm exec playwright test e2e/admin/configs.spec.ts e2e/admin/dealers.spec.ts e2e/admin/car-publish.spec.ts`
Expected: 全部 passed；三个弹窗无溢出、按钮右对齐。

- [ ] **Step 5: Commit**

```bash
git add apps/admin/src/pages/activities/ActivityPage.vue apps/admin/src/pages/admins/AdminUsersPage.vue apps/admin/src/pages/configs/ConfigsPage.vue apps/admin/src/pages/dealers/DealersPage.vue apps/admin/src/style.css
git commit -m "style(admin): 统一表单 label 宽度、必填标识与弹窗按钮（US-UX-04）"
```

### Task 4: 走查硬编码色值替换

**Files:**
- Modify: `apps/admin/src/pages/activities/ActivityPage.vue`
- Modify: `apps/admin/src/pages/admins/AdminUsersPage.vue`
- Modify: `apps/admin/src/pages/CarPublishPage.vue`
- Modify: `apps/admin/src/pages/cars/CarImagesDrawer.vue`
- Modify: `apps/admin/src/pages/configs/ConfigsPage.vue`
- Modify: `apps/admin/src/pages/DashboardPage.vue`

**Interfaces:**
- Consumes: 无。
- Produces: 无。

**精确替换：**
- `ActivityPage.vue`：`#6b7280→var(--color-ink-muted)`、`#dcdfe6→var(--color-line)`、`#409eff→var(--color-brand)`、`#909399→var(--color-ink-muted)`。
- `AdminUsersPage.vue`：`#6b7280→var(--color-ink-muted)`。
- `CarPublishPage.vue`：`#6b7280→var(--color-ink-muted)`、`#9ca3af→var(--color-neutral-500)`。
- `CarImagesDrawer.vue`：`#fff→var(--color-neutral-0)`。
- `ConfigsPage.vue`：`#909399→var(--color-ink-muted)`、`#c0c4cc→var(--color-neutral-400)`。
- `DashboardPage.vue`：`linear-gradient(90deg, #2457a7, #59d3c4)→linear-gradient(90deg, var(--color-brand), var(--color-accent))`。

- [ ] **Step 1: 执行替换**

按上表逐文件替换，不顺手改动其它样式。

- [ ] **Step 2: 确认无残留硬编码色值**

Run: `grep -rnE "#[0-9a-fA-F]{3,6}\\b" apps/admin/src --include="*.vue"`
Expected: 仅剩 Element Plus 需要但无法用变量的极少数值；本次清单内的色值全部消失。

- [ ] **Step 3: 全量 lint + 单测**

Run: `pnpm lint && pnpm test`
Expected: 全部通过。

- [ ] **Step 4: Commit**

```bash
git add apps/admin/src/pages
git commit -m "style(admin): 走查替换硬编码色值为设计变量（US-UX-04）"
```

### Task 5: 全量验证、自检记录与 PR

**Files:**
- Create: `docs/quality/Sprint5-UX-04-后台视觉自检记录.md`

**Interfaces:**
- Consumes: 前四个任务的成果。
- Produces: 可评审的 PR。

- [ ] **Step 1: 全量回归**

Run: `pnpm lint && pnpm typecheck && pnpm test && pnpm exec playwright test e2e/admin`
Expected: 全部通过。若有用例因选择器变化失败，修选择器对应的模板而不是删测试。

- [ ] **Step 2: 写自检记录**

`docs/quality/Sprint5-UX-04-后台视觉自检记录.md` 内容：
- 范围：导航分组、工作台、表单规范、色值走查四项及对应文件。
- 角色矩阵：EDITOR / REVIEWER / SUPER_ADMIN 各自可见菜单与快捷入口（贴 `buildNavGroups`/`buildQuickActions` 测试结论）。
- 命令与结果：上述全量回归命令及通过数。
- 遗留：交唐轩走查（任务书「后台走查」）；如有偏差记录在此。

- [ ] **Step 3: 浏览器人工走查**

Run: `pnpm dev`，逐页打开 8 个后台页面：无布局错位、无旧色残留、弹窗右对齐、窄屏 420px 抽屉正常。

- [ ] **Step 4: Commit 并推送分支**

```bash
git add docs/quality/Sprint5-UX-04-后台视觉自检记录.md
git commit -m "docs: 补充 US-UX-04 后台视觉自检记录"
git push -u origin feature/ux-04-admin-visual
```

- [ ] **Step 5: 创建 PR 并邀请评审**

```bash
gh pr create --title "feat(admin): 统一后台导航、工作台与表单规范（US-UX-04）" --body "$(cat <<'EOF'
## 概要
- 导航按角色分组（概览 / 内容管理 / 门店 / 系统），角色显隐保留
- 数据看板升级为工作台：按角色显示快捷入口
- 表单统一 label 宽度、必填星号、弹窗按钮右对齐
- 走查替换后台硬编码色值为 @tuyue/ui 设计变量

## 验证
- pnpm lint / typecheck / test / e2e/admin 全绿（见自检记录）

## 评审
- 依据 Sprint5 任务书，后台走查人：唐轩
EOF
)"
gh pr edit --add-reviewer Tangxuan888
```

Expected: PR 创建成功并请求唐轩评审（分支保护要求 ≥1 评审，不能自审自合）。

---

## Self-Review

- 规格覆盖：导航分组→T1；工作台→T2；表单规范→T3；逐页走查→T4；DoD 的走查记录→T5。角色过滤测试在 T1/T2。
- 步骤可执行性：每个测试步骤含精确断言与命令；样式步骤列出精确替换值。
- 类型一致性：`buildNavGroups`/`NavGroup`/`NavItem`、`buildQuickActions`/`QuickAction` 在各任务中命名一致。
- 风险项：窄屏抽屉、E2E 选择器、弹窗宽度均有对应回归步骤。
