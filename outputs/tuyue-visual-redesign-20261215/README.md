# 途越全站视觉重设计 ·「旗舰展厅」交付包（2026-12-15）

本目录整理第二轮全站视觉重设计的**验收材料**：改版后截图、检测对比、审计结论与复现方式。真正的代码与设计变量改动在 `途越/` 仓库内，与本目录同一个 PR 提交。

## 目录

```
outputs/tuyue-visual-redesign-20261215/
├─ README.md                 本文件
├─ AUDIT.md                  完整验收记录（方向、detect 对比、逐页评分、技术审计）
├─ screenshots/
│  ├─ desktop/               1440×900 全页截图（官网 10 页 + 后台登录 + 后台 8 页，WebP）
│  └─ responsive/            640 / 900 / 1024 三档 × 官网 10 个路由（WebP）
└─ assets/
   └─ car-photos-contact-sheet.jpg   新棚拍展车图联系表（14 台 × 3 张）
```

## 视觉方向：「旗舰展厅」（Gran Turismo Showroom）

按用户反馈从第一版纸墨复古方向整版重做：现代高级感、模块圆润，仿照奔驰 / 法拉利 / 宝马 / 兰博基尼官网的展厅气质与色系（不用于商业、无品牌标识）。

| 角色 | 色值 | 材料来源 / 用途 |
| --- | --- | --- |
| 页面底色 | `#eef0f3` | 冷银灰展厅地坪；全站 `body` / 页面底 |
| 展板 | `#ffffff` | 纯白哑光展板；卡片、筛选卡、表单卡、弹窗 |
| 结构色 | `#15181d` | 曜石黑暗房黑绒；主按钮、标题、页脚 |
| 强调色 | `#d10a1f`（悬停 `#a30616`） | 罗索红 Rosso Corsa 车漆；主 CTA、焦点环、差异标记、当前指示 |
| 深色舞台 | `#0a0c0f / #12151a / #1c2128` | 碳纤；只用于首页 Hero、图片舞台底、页脚 |
| 金色点缀 | `#a97d16 / #e2bd63` | 香槟金铭牌；深色舞台上的价格与高光 |
| 语义色 | 成功 `#157a4c` / 提醒 `#955206` / 告警 `#b31323` | 仪表盘状态灯；标签、审核状态 |

- **圆角阶梯**：控制件 `8 / 12 / 14px`，展板 `20px`，舞台 / Hero / 大区块 `28px`，标签 / 分页 / 更多链接 / 对比条按钮 `999px` 胶囊。
- **字体**：Manrope Variable（拉丁与数字）+ Noto Sans SC（中文）；JetBrains Mono 只用于参数表与编号。中文正文行高 1.7，不使用宋体、不使用英文大写 eyebrow 小标签。
- **阴影**：低对比多层自然落影（`--shadow-sm/md/lg`），展板悬停上浮 4px，按钮上浮 1px；`prefers-reduced-motion` 下全部关闭。
- **完整规范**：见 `途越/DESIGN.md`（色板材料来源、字号阶梯、圆角、阴影、组件纪律、图片出处）。

## 改动范围（PR 内容）

| 路径 | 改了什么 |
| --- | --- |
| `途越/packages/ui/src/tokens.css` | 全部设计变量重写为「旗舰展厅」：色板、字号 11–50px 十级阶梯、圆角 8–28px、多层阴影、动效、断点 |
| `途越/packages/ui/src/base.css` | 引入 `@fontsource-variable/manrope` + `noto-sans-sc`；中文行高、焦点环、选区色 |
| `途越/packages/ui/src/components/*` | `AppCard` 20px 圆角展板、`AppButton` 12px 圆角 + 悬停罗索红、`AppTag` 胶囊、`SectionHeading` 去除 eyebrow 依赖 |
| `途越/packages/ui/src/element-theme.css` | 后台主题层：EP 变量指向新色板、圆角 / 阴影 / 表格 / 分页映射；主题层覆盖看板折线图（PV 墨黑 / UV 红色虚线）、KPI 小字与 `.muted` 可读灰 |
| `途越/apps/web/src/**` | 首页 Hero / 卖点 / 热门车型 / 活动轮播、车型列表与详情、活动列表与详情、经销商、AI 选车、对比、设计规范、404 及空 / 错 / 骨架态全部换新世界 |
| `途越/apps/web/public/mock/**` | 14 台展车 × 3 张 + 活动图替换为新棚拍风 WebP（仅演示数据） |
| `途越/DESIGN.md` · `途越/PRODUCT.md` | 新视觉系统文档；设计原则与品牌承诺 |
| `途越/package.json` · `pnpm-lock.yaml` | 新增 `@fontsource-variable/manrope`（自托管字体，无运行时依赖） |
| `outputs/tuyue-visual-redesign-20261215/**` | 本交付包 |

未改动：`apps/api` 业务逻辑、`packages/contracts` 契约、路由表、Pinia 业务状态、`api.ts` 行为、埋点、i18n、表单校验、e2e 用例与 `data-testid` / `aria-label`（这些目录里若出现 diff，仅为仓库统一 Prettier 换行格式，不进入本 PR 范围之外的提交内容）。

## 验收结果（本地实测）

| 检查 | 结果 |
| --- | --- |
| `pnpm lint` | 通过（0 error / 0 warning） |
| `pnpm typecheck` | 通过（7 个 workspace 包） |
| `pnpm test` | 59 文件 / 365 用例通过 |
| `pnpm build` | 通过（web / admin / api） |
| `pnpm format:check` | 通过 |
| `pnpm test:e2e` | 103 用例通过（干净 API 初始态） |
| URL 级 detect（官网 13 条路由含 not-found 变体） | 改版前 24 warning / 10 advisory → 现在 **0 warning / 1 advisory**（`/design-system` 的 `em-dash-overuse` 是检测器把 `--text-*` 变量前缀 `--` 计成破折号，非文案问题） |
| 源码级 detect | `packages/ui/src` 0 条，`apps/web/src` 0 条 |
| 对比度 | URL 级告警全部清零 |
| 响应式 640 / 900 / 1024 | 10 个官网路由 `scrollWidth - clientWidth` 全部为 0 |
| 逐页评分 | 官网 10 页 8.5–9.0 / 10，后台 9 页 8.0 / 10（详见 `AUDIT.md`） |

已知说明：`apps/admin/src` 静态源码扫描仍有 39 条既有告警（改版前后台组件内写死的 rem 字号与旧蓝图 / 薄荷色值）；按「后台只经 `element-theme.css` 换肤、不改后台源码」的约束未改这些文件，页面上对应样式已在主题层被覆盖；渲染后的后台页面剩余告警均为 Element Plus 自带 CSS 内部样式。

## 本地查看

```bash
cd 途越
pnpm install
pnpm dev          # 官网 http://localhost:5173   后台 http://localhost:5174   接口 http://localhost:3000
pnpm test         # 单元测试
pnpm test:e2e     # 浏览器 E2E（需要本机 Chrome；接口需处于干净初始态）
```
