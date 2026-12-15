# 接入 OpenAI 兼容选车 Provider（DeepSeek）设计

## 背景与目标

AI 选车默认走本地规则推荐（关键词正则 + 参数打分），回答口语化需求时答非所问；Claude provider 需要境外网络。本期新增 OpenAI 兼容 provider，默认接 DeepSeek（`deepseek-flash`），保留规则推荐作为降级链路。

- 目标：配置 `AI_PROVIDER=openai` + `AI_API_KEY` 后，推荐与追问走 DeepSeek `deepseek-flash`；失败/超时/无 Key 自动降级回本地规则并标记 `degraded=true`。
- 非目标：不改推荐理由生成逻辑（仍由本地按车型参数生成，不交给模型）；不做流式输出；不做前端改动。

## 方案对比

- A（采用）：通用 OpenAI 兼容 provider，Node 原生 `fetch`，只加环境变量；换其他兼容厂商仅改 env。
- B（放弃）：厂商专用 SDK，引入额外依赖、锁厂商，本项目只用一次普通对话补全。

## 设计

1. `packages/contracts`：`AiRecommendProviderName` 增加 `OPENAI: 'openai'`。
2. `apps/api/src/ai/recommend-provider.ts`：
   - 抽出 `mapRecommendOutput(request, cars, carIds, message)`，Claude 与 OpenAI 兼容 provider 共用 id 校验与理由生成。
   - 新增 `OpenAiCompatibleProvider`：`POST {AI_BASE_URL}/chat/completions`，`Authorization: Bearer {key}`，解析 `choices[0].message.content` 为 JSON `{carIds,message}`。
   - 默认 `AI_BASE_URL=https://api.deepseek.com`、`AI_MODEL=deepseek-flash`、Key 读 `AI_API_KEY`（或 `DEEPSEEK_API_KEY`）。
3. `recommend.service.ts`：`AI_PROVIDER=claude|openai` 选对应主 provider，否则规则；服务层超时默认 15s（env `AI_TIMEOUT_MS` 可覆盖）；provider 自身请求超时 15s。
4. `.env.example`：补充 AI 配置段（默认 `AI_PROVIDER=rule`，Key 留空，不提交真实 Key）。
5. `apps/api/src/main.ts`：启动时用 `process.loadEnvFile` 加载 `apps/api/.env`（存在才加载，缺失静默跳过）。
6. 测试：`OpenAiCompatibleProvider` 单测（成功解析、非 2xx、非法 JSON/不存在的 id 抛错、无 Key 抛错）、推荐服务在 `AI_PROVIDER=openai` 下的选择与降级；全量 `pnpm test`、`pnpm typecheck`、`pnpm lint` 通过。

## 风险

- 外部模型额度与限流由平台控制，超限自动降级规则，不影响页面可用。
- 模型返回格式需为 JSON；解析失败按 provider 异常降级处理。
