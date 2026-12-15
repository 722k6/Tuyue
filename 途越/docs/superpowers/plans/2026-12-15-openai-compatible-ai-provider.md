# 接入 OpenAI 兼容（DeepSeek）选车 Provider 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增 OpenAI 兼容 provider（默认 DeepSeek，`AI_PROVIDER=openai`），失败自动降级回本地规则。

**Architecture:** 在现有 `RecommendationProvider` 抽象下新增 `OpenAiCompatibleProvider`，与 `ClaudeRecommendProvider` 共用车型 id 映射与本地理由生成；`RecommendService` 按 `AI_PROVIDER` 选主 provider。

**Tech Stack:** TypeScript、NestJS、Node 22 原生 fetch / `process.loadEnvFile`、Vitest、pnpm。

**Spec:** `docs/superpowers/specs/2026-12-15-openai-compatible-ai-provider-design.md`

## Global Constraints

- 不引入新依赖。
- 真实 API Key 不得写入仓库，`.env.example` 只留空位。
- 推荐理由仍由本地 `buildRecommendReasons` 生成，不用模型输出。
- 请求/响应结构不变，不改前端；`degraded=true` 时 provider 为 `rule`。

## Review Focus

- 模型返回非 JSON 或多余文本：应抛错降级，不崩服务。
- 模型返回不存在于车型库的 id：应抛错降级。
- 无 `AI_API_KEY` 时启用 openai：应降级回规则并标记 degraded。
- 超时：默认 15s，`AI_TIMEOUT_MS` 可覆盖。

---

### Task 1: contracts 枚举与 OpenAI 兼容 provider

**Files:**
- Modify: `packages/contracts/src/index.ts`（`AiRecommendProviderName`）
- Modify: `apps/api/src/ai/recommend-provider.ts`
- Create: `apps/api/test/ai-openai-provider.spec.ts`

**Interfaces:**
- Produces: `AiRecommendProviderName.OPENAI = 'openai'`
- Produces: `class OpenAiCompatibleProvider implements RecommendationProvider`
  - `constructor(apiKey?: string, model?: string, baseUrl?: string, timeoutMs?: number)`（默认读 `AI_API_KEY ?? DEEPSEEK_API_KEY`、`AI_MODEL ?? 'deepseek-flash'`、`AI_BASE_URL ?? 'https://api.deepseek.com'`、`15000`）
  - `readonly name = AiRecommendProviderName.OPENAI`

- [ ] **Step 1: 写失败测试** `apps/api/test/ai-openai-provider.spec.ts`，`vi.stubGlobal('fetch', ...)`：
  - 成功：fetch 返回 `{ choices: [{ message: { content: '{"carIds":["ty-ev-001"],"message":"推荐"}' } }] }` → 断言请求 URL 为 `https://api.deepseek.com/chat/completions`、`Authorization: Bearer test-key`，结果 `provider==='openai'`、`items[0].car.id==='ty-ev-001'`、`message==='推荐'`，`reasons` 非空。
  - 非 2xx → reject。
  - 内容不是 JSON → reject。
  - `carIds` 含库外 id 且无有效项 → reject。
  - 无 key → reject（`AI_API_KEY 未配置`）。
- [ ] **Step 2: 运行测试确认失败**：`pnpm --filter @tuyue/api test -- apps/api/test/ai-openai-provider.spec.ts`
- [ ] **Step 3: 实现**
  - contracts 增加 `OPENAI: 'openai'`。
  - 抽出 `mapRecommendOutput(request, cars, carIds, message)` 供 Claude 与新 provider 复用。
  - 实现 `OpenAiCompatibleProvider`（fetch + timeout + `extractJson` + 同上校验）。
- [ ] **Step 4: 跑测试通过**
- [ ] **Step 5: Commit** `feat(api): 新增 OpenAI 兼容（DeepSeek）推荐 provider`

### Task 2: 服务层选择、超时与降级

**Files:**
- Modify: `apps/api/src/ai/recommend.service.ts`
- Modify: `apps/api/src/ai/recommend-provider.ts`（Claude 超时 15s）
- Modify: `apps/api/test/ai-recommend.service.spec.ts`

**Interfaces:**
- Consumes: `OpenAiCompatibleProvider`、`AiRecommendProviderName.OPENAI`

- [ ] **Step 1: 写失败测试**：`AI_PROVIDER=openai` 且无 Key 时 `new RecommendService()` 的 `recommend` 返回 `degraded===true`、`provider==='rule'`；设置 `AI_PROVIDER=openai` + stub fetch 成功时返回 `provider==='openai'`、`degraded===false`。测试后恢复环境变量。
- [ ] **Step 2: 运行确认失败**
- [ ] **Step 3: 实现**：`selectProvider` 支持 `claude`/`openai`；`DEFAULT_TIMEOUT_MS = 15_000`；`CLAUDE_TIMEOUT_MS = 15_000`。
- [ ] **Step 4: 跑测试通过**
- [ ] **Step 5: Commit** `feat(api): AI 服务支持 OpenAI 兼容 provider 选择并放宽超时`

### Task 3: env 加载与文档

**Files:**
- Modify: `apps/api/src/main.ts`（`process.loadEnvFile` 加载 `.env`，不存在静默）
- Modify: `.env.example`（AI 配置段）
- Modify: `docs/superpowers/specs/2026-12-15-openai-compatible-ai-provider-design.md` 如需同步
- Create: `apps/api/test/env-loading.spec.ts`（可选：验证无 .env 不抛错）

- [ ] **Step 1: 实现 env 加载与 `.env.example` 注释**（`AI_PROVIDER=rule`、`AI_API_KEY=`、`AI_BASE_URL=https://api.deepseek.com`、`AI_MODEL=deepseek-flash`、`AI_TIMEOUT_MS=15000`、`ANTHROPIC_API_KEY=`）
- [ ] **Step 2: 全量验证**：`pnpm lint`、`pnpm typecheck`、`pnpm test`
- [ ] **Step 3: Commit** `docs(api): 补充 AI provider 环境变量说明与 .env 加载`
