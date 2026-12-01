import { AiRecommendProviderName, type AiRecommendRequest } from '@tuyue/contracts';
import { describe, expect, it } from 'vitest';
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
