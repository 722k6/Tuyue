import {
  AiRecommendProviderName,
  type AiRecommendRequest,
  type AiRecommendResponse,
  type CarDetail,
} from '@tuyue/contracts';
import {
  ClaudeRecommendProvider,
  OpenAiCompatibleProvider,
  RuleRecommendProvider,
  type RecommendationProvider,
  type RecommendOutput,
} from './recommend-provider.js';

const DEFAULT_TIMEOUT_MS = 20_000;

function withTimeout<T>(task: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('AI_TIMEOUT')), timeoutMs);
  });
  return Promise.race([task, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function selectProvider(): RecommendationProvider {
  if (process.env.AI_PROVIDER === AiRecommendProviderName.CLAUDE) {
    return new ClaudeRecommendProvider();
  }
  if (process.env.AI_PROVIDER === AiRecommendProviderName.OPENAI) {
    return new OpenAiCompatibleProvider();
  }
  return new RuleRecommendProvider();
}

/**
 * AI 选车入口。主 provider 失败或超时即退回本地规则，并标记 degraded，
 * 保证外部模型不可用时前台仍能拿到基于真实车型库的结果（PRD 降级要求）。
 */
export class RecommendService {
  constructor(
    private readonly primary: RecommendationProvider = selectProvider(),
    private readonly fallback: RecommendationProvider = new RuleRecommendProvider(),
    private readonly timeoutMs = Number(process.env.AI_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS),
  ) {}

  async recommend(
    request: AiRecommendRequest,
    cars: readonly CarDetail[],
  ): Promise<AiRecommendResponse> {
    try {
      const output: RecommendOutput = await withTimeout(
        this.primary.recommend({ request, cars }),
        this.timeoutMs,
      );
      return { ...output, degraded: false, provider: this.primary.name };
    } catch {
      const output = await this.fallback.recommend({ request, cars });
      return { ...output, degraded: true, provider: this.fallback.name };
    }
  }
}

export const recommendService = new RecommendService();
