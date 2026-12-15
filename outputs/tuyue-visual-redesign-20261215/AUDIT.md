# 途越 · 第二轮重设计验收记录（旗舰展厅 Gran Turismo Showroom）

日期：2026-12-15 · 范围：`apps/web` 全部页面 + 共享组件 + `packages/ui` 主题层 + 后台（仅经 `element-theme.css`）

## 1. 用户反馈与方向变更

第一版「交付检验单」（暖纸 `#f7f4ec` + 墨线 + 方角 + 宋体）被用户否决：底色太复古、与内容模块不搭，模块四周太尖锐。用户要求「现代高级风格」、模块更圆润，并明示可仿照奔驰 / 法拉利 / 宝马 / 兰博基尼官网的模板与色系搭配，只看最终效果。

新方向：「旗舰展厅」

- 页面底色：冷银灰展台 `#eef0f3`（`--color-surface-sunken`）
- 展板：纯白 `#ffffff`，`--radius-lg` 20px 圆角，1px `#dfe3e8` 描边 + `--shadow-sm` 柔和多层落影，悬停抬升 4px + `--shadow-md`
- 结构重量：曜石黑 `#15181d`（主按钮、标题、导航下划线）
- 唯一高饱和声部：罗索红 `#d10a1f`（主 CTA、Hero 角标、焦点环、区别标记、活动轮播当前点），悬停 `#a30616`
- 深色舞台：碳纤 `#0a0c0f / #12151a / #1c2128` 只用于首页 Hero、图片舞台底与页脚
- 金色点缀：香槟金 `#a97d16 / #e2bd63` 只用于价格与铭牌
- 字体：Manrope Variable（拉丁/数字）+ Noto Sans SC（中文），等宽 JetBrains Mono 仅参数表/编号
- 圆角阶梯：8 / 12 / 14 / 20 / 28 / 999px；标签、分页、更多链接、对比条按钮为胶囊

## 2. 为什么不是品类默认（"why not category default"）

汽车站点的默认模板是「深蓝 + 金属银 + 速度线 / 深色霓虹科技感」：大面积深蓝底、青蓝渐变、发光描边、英文大写 eyebrow 小标签、锐利小圆角。这一版没有走这条路：

1. 底色是冷银灰展厅地坪而非深蓝或纯白，白展板浮在上面形成真实的展陈层次；
2. 强调色是罗索红（Rosso Corsa）而非蓝色，且严格控制在行动与差异标记上（一屏红色面积 ≤ 5%）；
3. 深色只出现在「进店—暗房看车—出门」的 Hero 与页脚两端，不是全站暗黑；
4. 圆角厚实圆润（展板 20px、舞台 28px）而非锋利小圆角，也不是复古纸墨风格；
5. 所有文字都是中文直述标题，没有一个英文大写 eyebrow；字体避开 Inter / Roboto / Geist / Space Grotesk 等过用清单；
6. 颜色全部指回真实材料：展厅白 / 冷银灰 / 曜石黑 / 罗索红 / 香槟金 / 仪表盘状态灯。

## 3. 页面清单（新世界已落地）

| 页面 | 路由 | 关键变化 |
| --- | --- | --- |
| 首页 | `/` | 深色碳纤 Hero 大圆角舞台（左侧标题+红色主 CTA，右侧 TOP1 车卡+香槟金价格）；白色圆角展车卡 3 列；4 个圆形红色浅底图标托底的卖点卡；大圆角活动轮播；全部新棚拍车图 |
| 车型列表 | `/cars` | 白色圆角筛选卡、12px 圆角输入框 + 红色焦点环、圆角展车卡网格、胶囊分页 |
| 车型详情 | `/cars/ty-suv-001` | 28px 深色画廊舞台 + 胶囊计数器、白色事实栏卡、白色参数分组卡、圆角配置器、红色价格 |
| 活动列表 | `/activities` | 圆角活动卡、胶囊状态标签、圆角封面 |
| 活动详情 | `/activities/activity-001` | 28px 大圆角封面 + 白色圆角正文卡、绿色胶囊标签、红色主操作 |
| 经销商 | `/dealers` | 白色筛选卡、圆角地图卡（保留 mock 点位交互）、选中门店红色左边框 + 淡红底 + 抬升 |
| AI 选车 | `/ai` | 白色圆角对话流卡、用户气泡保持 `#16324a`（e2e 钉住）、圆角输入坞、推荐卡圆角展板 |
| 车型对比 | `/compare` | 胶囊清空按钮、圆角对比表、差异参数 26% 香槟高亮 + 3px 红色左标线 |
| 设计规范 | `/design-system` | 已更新为「旗舰展厅」的色板、10 级字号阶梯、圆角/阴影、按钮、标签、卡片、分区标题 |
| 404 / 车型不存在 / 活动不存在 | — | 圆角白卡 + 中性灰大字码 + 曜石黑主按钮 |
| 后台 8 页 + 登录 | 5174 | 仅经 `element-theme.css` 映射：曜石黑主按钮、20px 圆角卡片/弹窗、胶囊标签与分页、12px 圆角输入；看板折线图（PV 墨黑、UV 红色虚线、中性面积、深色提示框）与 KPI 小字在主题层统一 |

## 4. 检测结果（detect）

URL 级（localhost:5173，`.impeccable/scans/after-v2/url-*.json`）：

| 路由 | 改版前（warning / advisory） | 第二轮后（warning / advisory） |
| --- | --- | --- |
| `/` | 9 / 0 | 0 / 0 |
| `/cars` | 1 / 0 | 0 / 0 |
| `/cars/:id` | 1 / 0 | 0 / 0 |
| `/cars/:missing` | — | 0 / 0 |
| `/activities` | 1 / 1 | 0 / 0 |
| `/activities/:id` | 0 / 1 | 0 / 0 |
| `/activities/:missing` | — | 0 / 0 |
| `/dealers` | 2 / 1 | 0 / 0 |
| `/ai` | 2 / 1 | 0 / 0 |
| `/compare` | 0 / 1 | 0 / 0 |
| `/design-system` | 7 / 3 | 0 / 1（advisory：`em-dash-overuse`，检测器把字号阶梯里的 `--text-*` 变量前缀 `--` 计成破折号，非文案问题） |
| 404 | 1 / 0 | 0 / 0 |
| 后台登录 5174/login | 0 / 2 | 0 / 0 |
| **合计** | **24 / 10** | **0 / 1** |

源码级：`packages/ui/src` 0 条，`apps/web/src` 0 条（修正地图聚焦标记 `#ff8a00` → token 罗索红 `#d10a1f` 后归零）。`apps/admin/src` 仍有 39 条既有源码告警（TrendChart / CmsLayout / DashboardPage 等旧内联 rem、旧蓝图 36 87 167 与薄荷 59d3c4 的静态值），按「后台只经 element-theme.css」的约束未改后台源码；渲染后页面里这些值已被主题层覆盖，剩余 warning 均为 Element Plus 自带 CSS 内部样式（el-input-group 拼接、el-radio-button 边线、菜单右边线、Helvetica Neue 字体名）。

## 5. 逐页评分（critique，≥ 8/10 达标）

| 页面 | 分数 | 理由 |
| --- | --- | --- |
| 首页 | 9.0 | 深色 Hero 与白展板节奏清晰，红色只落在 CTA / 角标 / 当前点；车图与文案对应 |
| 车型列表 | 8.5 | 筛选卡与车卡层级分明，空格与密度平衡；筛选控件较多仍需按行扫描 |
| 车型详情 | 8.5 | 画廊舞台—事实栏—参数分组—配置器的阅读顺序自然；配置器小字较多但可读性达标 |
| 活动列表 | 8.5 | 三列圆角卡 + 胶囊状态清晰；活动数量少时留白偏多 |
| 活动详情 | 8.5 | 大图 + 白色正文卡组合稳定，信息层级明确 |
| 经销商 | 8.5 | 地图卡与门店卡选中态联动明确；mock 地图点位密度高时有轻微重叠 |
| AI 选车 | 8.5 | 对话流、输入坞、推荐卡统一在同一圆角语言；用户气泡钉住色与主题调和 |
| 车型对比 | 8.5 | 差异高亮直接，表格滚动容器处理干净 |
| 设计规范 | 8.5 | 色板 / 字号 / 圆角 / 组件全部对应 tokens，可当验收清单 |
| 404 | 8.5 | 干净、克制、有明确出口 |
| 后台（9 页） | 8.0 | 仅主题层换肤即达成统一；受 Element Plus 组件结构与既有页面风格限制，未做版式重排 |

## 6. 技术审计（audit）

- **无障碍**：全站 `:focus-visible` 2px 罗索红焦点环（`--shadow-focus` 定义）；深底次要字统一 `--color-neutral-400`（≥ 4.5:1）；白底上 404 码与占位码用 `--color-neutral-500`；表单 placeholder 用 `--color-ink-muted` 且 `opacity: 1`；图片 alt、图标按钮 aria-label 未改；`prefers-reduced-motion` 关闭位移/缩放动效；对比度告警从 24 条降至 0。
- **响应式**：640 / 900 / 1024 三档对 10 个官网路由全量截图（`.impeccable/review/v2/responsive/<width>-<page>/full.png`），`documentElement.scrollWidth - clientWidth` 全部为 0；首页车卡 3→2→1 列，筛选卡与表格在窄屏堆叠/内部滚动；后台表格 ≤900px 横向滚动且操作列固定。
- **性能**：字体仅自托管 Manrope Variable + Noto Sans SC Variable，字重按需切片；车图统一 WebP（主图约 1600×1000、q84），卡片图 `loading="lazy"`；无新增运行时依赖（未引入任何 CSS 框架或动画库）；构建产物构建成功，admin 主包 735 kB / gzip 238 kB（Element Plus 全量注册所致，属既有架构）。
- **测试**：`pnpm lint` 通过；`pnpm typecheck` 全 workspace 通过；`pnpm test` 59 文件 / 365 用例通过；`pnpm build` 通过；`pnpm format:check` 通过；`pnpm test:e2e` 103 用例通过（API 重置为干净初始态后运行）。

## 7. 截图索引

- 最终桌面（1440×900 全页）：`screenshots/desktop/<page>.webp`（由 1440×900 全页 PNG 转 WebP q84），页面：home / cars / car-detail / activities / activity-detail / dealers / ai / compare / design-system / not-found / admin-login / admin-dashboard / admin-cars / admin-car-publish / admin-reviews / admin-activities / admin-dealers / admin-configs / admin-admins
- 三档响应式：`screenshots/responsive/<640|900|1024>-<page>.webp`（10 个官网路由 × 640 / 900 / 1024）
- 车图 / 活动图联系表：`assets/car-photos-contact-sheet.jpg`

## 8. 设计变量与文件

- `packages/ui/src/tokens.css`：全部新值（已写入 DESIGN.md 对照）
- `packages/ui/src/base.css`：Manrope + Noto Sans SC 引入、中文行高 1.7、焦点环、选区
- `packages/ui/src/components/AppCard.vue`、`AppButton.vue`、`AppTag.vue`、`SectionHeading.vue`
- `packages/ui/src/element-theme.css`：EP 变量 + 圆角/阴影/表格/分页映射 + 看板图表与 KPI 主题层覆盖
- `packages/ui/test/tokens.spec.ts`：同意图新数值断言（hero 三档色、`--shadow-hero`、卖点区圆角/色值/字号全部走 tokens，未删放宽任何 guard）
- `DESIGN.md`：已重写为「旗舰展厅」系统（含材料来源、字号阶梯、圆角、阴影、组件纪律、资产出处）
