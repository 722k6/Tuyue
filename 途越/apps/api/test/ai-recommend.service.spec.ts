import { AiRecommendProviderName, type AiRecommendRequest } from '@tuyue/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { carRepository } from '../src/car-repository.js';
import {
  RuleRecommendProvider,
  type RecommendationProvider,
  type RecommendOutput,
} from '../src/ai/recommend-provider.js';
import { RecommendService } from '../src/ai/recommend.service.js';

const REQUEST: AiRecommendRequest = { query: '家用 SUV' };

describe('AI 推荐降级', () => {
  const cars = carRepository.listPublishedDetails();

  it('主 provider 超时后退回本地规则并标记 degraded', async () => {
    const hanging: RecommendationProvider = {
      name: AiRecommendProviderName.CLAUDE,
      recommend: () => new Promise<RecommendOutput>(() => {}),
    };
    const service = new RecommendService(hanging, new RuleRecommendProvider(), 20);

    const result = await service.recommend(REQUEST, cars);

    expect(result.degraded).toBe(true);
    expect(result.provider).toBe('rule');
    expect(result.items.length).toBeGreaterThan(0);
  });

  it('主 provider 报错后同样退回本地规则', async () => {
    const failing: RecommendationProvider = {
      name: AiRecommendProviderName.CLAUDE,
      recommend: () => Promise.reject(new Error('upstream down')),
    };
    const service = new RecommendService(failing, new RuleRecommendProvider(), 1_000);

    const result = await service.recommend(REQUEST, cars);

    expect(result.degraded).toBe(true);
    expect(result.provider).toBe('rule');
  });

  it('默认使用规则 provider，不标记降级', async () => {
    const service = new RecommendService();

    const result = await service.recommend(REQUEST, cars);

    expect(result.degraded).toBe(false);
    expect(result.provider).toBe('rule');
  });
});

describe('AI_PROVIDER=zhipu 的 provider 选择', () => {
  const cars = carRepository.listPublishedDetails();
  const originalProvider = process.env.AI_PROVIDER;
  const originalKey = process.env.ZHIPU_API_KEY;

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalProvider === undefined) delete process.env.AI_PROVIDER;
    else process.env.AI_PROVIDER = originalProvider;
    if (originalKey === undefined) delete process.env.ZHIPU_API_KEY;
    else process.env.ZHIPU_API_KEY = originalKey;
  });

  it('未配置 Key 时降级回规则并标记 degraded', async () => {
    process.env.AI_PROVIDER = 'zhipu';
    delete process.env.ZHIPU_API_KEY;

    const result = await new RecommendService().recommend(REQUEST, cars);

    expect(result.degraded).toBe(true);
    expect(result.provider).toBe('rule');
  });

  it('配置 Key 后调用智谱并返回 zhipu provider', async () => {
    process.env.AI_PROVIDER = 'zhipu';
    process.env.ZHIPU_API_KEY = 'test-key';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: '{"carIds":["ty-ev-001"],"message":"推荐"}' } }],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      ),
    );

    const result = await new RecommendService().recommend(REQUEST, cars);

    expect(result.degraded).toBe(false);
    expect(result.provider).toBe('zhipu');
    expect(result.items[0]?.car.id).toBe('ty-ev-001');
  });
});
