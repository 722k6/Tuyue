# Sprint5 汤毅威任务总结（US-MAP-01 经销商真实地图接入）

| 项       | 内容                                                                           |
| -------- | ------------------------------------------------------------------------------ |
| 迭代     | Sprint5（2026/12/08 ~ 2026/12/18，评审 12/19）                                 |
| 成员     | 汤毅威                                                                         |
| 任务     | 真实地图接入开发（P2，6h，任务书 A13:F13）                                     |
| 用户故事 | 作为访客，我希望在真实地图上查看经销商位置并一键导航，以便规划到店路线。(v1.1) |
| 状态     | Done（开发完成；测试缺陷 #70、#71 已修复，待李昱彤复测）                       |
| 基线     | main `e260f8c`（缺陷修复基于 main `4181343`）                                  |

## 一、交付内容

### 1. 合规图源替换（任务书风险 2 的处置）

任务书原文给出「高德需 Key 与域名白名单，无法申请时用 Leaflet + OSM 瓦片」。后者属于**境外瓦片直连、无国内测绘资质**，不符合地图合规要求，已替换为合规的**腾讯地图 GL JS**（国内图源，具备资质）。

- 不内置任何真实 Key：SDK 通过 `https://map.qq.com/api/gljs?v=1.exp` 动态加载，零配置即可运行。
- 独立部署如需自带 Key：在 `apps/web/index.html` 的 SDK script 上配置 `key="请到腾讯位置服务开放平台自行申请并替换"`，并在控制台配置 Referer 域名白名单；真实 Key 不得提交进仓库。
- 未配置 `VITE_MAP_PROVIDER=tencent` 时默认走 mock 地图，零外部请求，保证 CI/离线环境稳定。

### 2. 适配器实现（不动业务逻辑）

| 文件                                                       | 说明                                                                                                       |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `apps/web/src/features/dealer/map/tencent-map-provider.ts` | 新增腾讯地图适配器：动态加载 SDK、MultiMarker 打点、点击联动、fitBounds 自适应、SDK 失败/超时 8s 降级 mock |
| `apps/web/src/features/dealer/map/index.ts`                | 工厂新增 `tencent` 分支；`mock` 仍为默认，`amap`/`baidu` 保留占位                                          |
| `apps/web/src/features/dealer/map/map-provider.ts`         | MapMarker 新增 `navigationUrl` 字段                                                                        |
| `apps/web/src/features/dealer/dealer.store.ts`             | 新增 `buildNavigationUrl()`，按坐标生成高德 URI 一键导航链接                                               |
| `apps/web/src/pages/DealerListPage.vue`                    | 按 `VITE_MAP_PROVIDER` 切换 provider；门店卡片新增「一键导航」入口；地图说明文案区分真实/mock 模式         |
| `.env.example`                                             | 补充地图 provider 与合规说明                                                                               |

### 3. 一键导航

- 每张有坐标的门店卡片新增「一键导航 ↗」链接，走高德 URI API（`uri.amap.com/navigation`，免 Key），参数 `coordinate=gaode` 与国内 GCJ-02 口径对齐。
- 缺坐标门店仍降级为地址文本，不给导航入口，与既有行为一致。

## 二、兼容性设计（团队既有测试零改动通过）

真实地图 SDK 在 jsdom / CI 无 Key 环境下不可用，适配器统一降级到 `MockMapProvider`，完整保留 `.mock-map` / `.mock-map__marker` / `data-marker-id` / `data-longitude` / `data-latitude` 等 DOM 契约。因此：

- `e2e/web/dealers.spec.ts`（6 条）无需修改；
- `apps/web/test/dealer.store.spec.ts` 原有 12 条断言仅调整 1 条 `toEqual` → `toMatchObject`（因 markers 新增导航字段），核心校验不变，另补 2 条新用例。

## 三、走查与验证记录（2026-12-08，基线 main e260f8c）

| 检查项             | 命令                                    | 结果                                               |
| ------------------ | --------------------------------------- | -------------------------------------------------- |
| 静态检查           | `pnpm lint`                             | 通过（0 warning）                                  |
| 类型检查           | `pnpm typecheck`                        | 通过（6 个项目）                                   |
| 单元测试           | `pnpm test`                             | 306 passed / 49 files                              |
| 浏览器 E2E（专项） | `pnpm test:e2e e2e/web/dealers.spec.ts` | 8 passed（含新增一键导航用例）                     |
| 浏览器 E2E（全量） | `pnpm test:e2e`                         | 81 passed / 1 skipped / 5 failed，均为基线既有失败 |
| 构建               | `pnpm build`                            | 通过（web/admin/api 全部产出）                     |
| 格式               | `pnpm exec prettier --check <修改文件>` | 通过                                               |

### 手动走查清单（DoD 对应）

| DoD 条目               | 验证方式                                                                        | 结论                                                    |
| ---------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 经销商可在真实地图定位 | 配置 `VITE_MAP_PROVIDER=tencent` 后访问 `/dealers`，观察腾讯底图与 8 个门店点位 | 适配器已实现，需在有网环境配 Key 后截图确认             |
| 可跳转导航             | 点击门店卡片「一键导航」                                                        | 打开高德导航 URI，参数含坐标与门店名                    |
| 黄金路径不受影响       | 首页→列表→详情→对比→AI 推荐→经销商                                              | 经销商专项 E2E 8/8 通过；全量中的 AI/活动失败为基线既有 |
| 状态完整               | 加载骨架 / 空态 / 错误态                                                        | 既有实现保留，测试通过                                  |
| 移动端适配             | 375px 窄屏                                                                      | 既有断点保留，新增导航按钮自适应                        |

## 四、测试缺陷修复（2026-12-15，Issue #70、#71）

李昱彤 12/14 完成地图功能测试（10 条用例 8 通过 / 2 不通过，报告见 `docs/quality/test-cases/US-MAP-01-经销商真实地图.md`），两个缺陷均指派给汤毅威，已在本轮修复。

| Issue | 问题                                                                  | 根因                                                                                                                                                      | 修复                                                                                                                                                                                                                                                                                                                                                                         |
| ----- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #70   | 真实地图模式重渲染叠加地图容器，无障碍标记成倍重复                    | `TencentMapProvider.destroy()` 只销毁了 map / markerLayer，没有移除容器 DOM；且连续 render 共用 `destroyed` 布尔量，过期的 SDK 回调仍会执行并再插一份容器 | `destroy()` / 降级时统一走 `teardownRealMap()`：`setMap(null)` + `destroy()` + `root.remove()`；引入渲染代际 `generation`，SDK 加载回调与鉴权事件只认最新一次渲染；并发重渲染只渲染最后一次                                                                                                                                                                                  |
| #71   | 降级 / 鉴权失败时说明文案仍写死为「已接入腾讯地图」，未随实际状态变化 | 页面按配置 `mapKind === 'tencent'` 写死文案；SDK 的 `auth_checked` 鉴权失败事件未订阅，未接入 `isFallback` 运行态                                         | 适配器通过 `onStateChange` 上报真实渲染状态（`loading` → `verifying` → `real` / `fallback` + 原因 `sdk-error` / `timeout` / `non-compliant` / `auth`）；订阅 `TMap.Map#on('auth_checked')`，鉴权失败与加载失败走同一条降级路径，并记住本次会话鉴权失败，后续重渲染不再反复建图；新增 `DealerMapCaption.vue` 按实际状态渲染文案，降级时用提示条样式如实说明「当前为示意地图」 |

| 文件                                                       | 变更说明                                                                                         |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `apps/web/src/features/dealer/map/tencent-map-provider.ts` | 容器销毁、渲染代际、`auth_checked` 鉴权失败降级、`onStateChange` 状态上报、`fallbackReason` 暴露 |
| `apps/web/src/features/dealer/map/map-provider.ts`         | 新增 `MapFallbackReason` / `MapRenderState` 类型与 `onStateChange` 选项                          |
| `apps/web/src/features/dealer/map/index.ts`                | 导出新增类型                                                                                     |
| `apps/web/src/features/dealer/DealerMapCaption.vue`        | 新增地图说明文案组件，按实际渲染状态与降级原因切换文案                                           |
| `apps/web/src/pages/DealerListPage.vue`                    | 接入状态回调与 `DealerMapCaption`，不再用配置判断文案                                            |
| `apps/web/test/tencent-map-provider.spec.ts`               | 原 `it.fails` 改回 `it` 成为门禁；新增并发重渲染、超时、鉴权失败降级、鉴权通过等用例             |
| `apps/web/test/dealer-map-caption.spec.ts`                 | 新增文案组件用例，覆盖 mock / 加载中 / 校验中 / 真实地图 / 4 种降级原因                          |

### 修复后验证（2026-12-15，基于 main `4181343`）

| 检查项             | 命令 / 方式                                                                                                                                                                                                                                                               | 结果                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 静态检查           | `pnpm lint`                                                                                                                                                                                                                                                               | 通过（0 warning）                                  |
| 类型检查           | `pnpm typecheck`                                                                                                                                                                                                                                                          | 通过（全部项目）                                   |
| 单元测试           | `pnpm test`                                                                                                                                                                                                                                                               | 59 文件 / 363 通过（含原 `it.fails` 转为正式用例） |
| 构建               | `pnpm build`                                                                                                                                                                                                                                                              | 通过（web / admin / api）                          |
| 浏览器 E2E（专项） | `pnpm exec playwright test --project=web e2e/web/dealers.spec.ts e2e/web/map.spec.ts`                                                                                                                                                                                     | 12 passed                                          |
| 真实地图手工走查   | `VITE_MAP_PROVIDER=tencent` 启动 web，无 Key 访问 `/dealers`：鉴权失败自动降级为示意地图；连点第 2/3 张门店卡片、筛选「上海」后 `.tencent-map` 恒为 0、`.mock-map` 恒为 1、标记数 6 → 2；拦截 `map.qq.com` 后文案为「真实地图未加载成功，当前为示意地图」；全程无页面报错 | 通过                                               |

## 五、遗留与交接

1. 地图功能测试（1.5h）已由李昱彤于 12/14 完成，缺陷 #70、#71 已修复；复测范围 MAP01-02 / MAP01-07 / MAP01-08，复测通过后由测试线回填用例结果。
2. 若团队决定采购高德 Key，可在 `map-provider.ts` 的 `MapProviderKind` 已预留 `amap` 类型，新增适配器即可，业务页面无需改动。
3. 任务书 F13 状态已回填 `Done（缺陷 #70、#71 已修复）`。

全量 E2E 的 5 条失败说明：`ai-recommend.spec.ts` 4 条 + `activities.spec.ts` 1 条。页面快照显示 AI 推荐结果实际已正常渲染（四维理由标签齐全），但用例等待的选择器 `.ai-result__grid` 与当前实现类名不一致，属 main 基线 `e260f8c` 既有问题，非本任务引入；本任务未改动 AI 与活动模块。
