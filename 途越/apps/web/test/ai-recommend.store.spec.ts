// @vitest-environment jsdom
import { EnergyType, PublishStatus, type AiRecommendItem } from '@tuyue/contracts';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAiRecommendStore } from '../src/features/ai/ai.store';

const ITEM: AiRecommendItem = {
  car: {
    id: 'ty-suv-001',
    name: '途越远行',
    series: '远行系列',
    energyType: EnergyType.GASOLINE,
    tagline: '从容应对每一段旅程',
    thumbnailUrl: '/mock/cars/ty-suv-001.webp',
    priceMinCents: 18_990_000,
    priceMaxCents: 23_990_000,
    publishStatus: PublishStatus.PUBLISHED,
  },
  score: 92,
  reasons: [{ dimension: 'power', label: '动力', detail: '185kW · 8.1s 破百', score: 82 }],
};

function stubFetch(
  payload: unknown,
  options: { ok?: boolean; status?: number; error?: { code: string; message: string } } = {},
): ReturnType<typeof vi.fn> {
  const mock = vi.fn().mockResolvedValue({
    ok: options.ok ?? true,
    status: options.status ?? 200,
    json: async () =>
      options.ok === false
        ? { success: false, error: options.error, requestId: 'req-ai' }
        : { success: true, data: payload, requestId: 'req-ai' },
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

function bodyOf(mock: ReturnType<typeof vi.fn>): Record<string, unknown> {
  const init = mock.mock.calls[0]?.[1] as RequestInit | undefined;
  return JSON.parse(String(init?.body)) as Record<string, unknown>;
}

describe('ai recommend store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it('把万元预算换算成分发给接口，并带上访客标识', async () => {
    const mock = stubFetch({
      items: [ITEM],
      message: '为你找到 1 款车型。',
      degraded: false,
      provider: 'claude',
    });
    const ai = useAiRecommendStore();

    ai.form.query = '  家庭用车，预算 20-25 万  ';
    ai.form.budgetMinWan = '20';
    ai.form.budgetMaxWan = '25';
    await ai.submit();

    expect(mock).toHaveBeenCalledTimes(1);
    expect(mock.mock.calls[0]?.[0]).toContain('/v1/ai/recommend');

    const init = mock.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe('POST');
    const headers = init.headers as Record<string, string>;
    expect(headers['x-visitor-id']).toBeTruthy();

    // 需求文本两端空白必须去掉，否则后端长度校验和展示都对不上
    expect(bodyOf(mock)).toEqual({
      query: '家庭用车，预算 20-25 万',
      budgetMinCents: 20_000_000,
      budgetMaxCents: 25_000_000,
    });

    expect(ai.status).toBe('ready');
    expect(ai.items).toHaveLength(1);
    expect(ai.provider).toBe('claude');
  });

  it('预算留空时不下发预算字段，而不是发 0', async () => {
    const mock = stubFetch({
      items: [],
      message: '没有匹配到车型。',
      degraded: false,
      provider: 'rule',
    });
    const ai = useAiRecommendStore();

    ai.form.query = '想要一台轿车';
    await ai.submit();

    expect(bodyOf(mock)).toEqual({ query: '想要一台轿车' });
  });

  it('需求为空时本地拦截，不发请求', async () => {
    const mock = stubFetch({ items: [] });
    const ai = useAiRecommendStore();

    ai.form.query = '   ';
    await ai.submit();

    expect(mock).not.toHaveBeenCalled();
    expect(ai.formError).toBe('请先描述你的购车需求');
    expect(ai.status).toBe('idle');
  });

  it('预算下限高于上限时本地拦截', async () => {
    const mock = stubFetch({ items: [] });
    const ai = useAiRecommendStore();

    ai.form.query = '想要一台 SUV';
    ai.form.budgetMinWan = '30';
    ai.form.budgetMaxWan = '20';
    await ai.submit();

    expect(mock).not.toHaveBeenCalled();
    expect(ai.formError).toBe('预算下限不能高于上限');
  });

  it('预算填了非数字时提示格式错误', async () => {
    const mock = stubFetch({ items: [] });
    const ai = useAiRecommendStore();

    ai.form.query = '想要一台 SUV';
    ai.form.budgetMaxWan = '二十万';
    await ai.submit();

    expect(mock).not.toHaveBeenCalled();
    expect(ai.formError).toContain('预算上限');
  });

  it('主思路降级时保留 degraded 标记，供页面如实提示', async () => {
    stubFetch({ items: [ITEM], message: '已按规则筛选。', degraded: true, provider: 'rule' });
    const ai = useAiRecommendStore();

    ai.form.query = '想要一台 SUV';
    await ai.submit();

    expect(ai.degraded).toBe(true);
    expect(ai.provider).toBe('rule');
  });

  it('接口失败时进错误态并保留服务端文案', async () => {
    stubFetch(null, {
      ok: false,
      status: 401,
      error: { code: 'VISITOR_LOGIN_REQUIRED', message: '请先登录或提供访客标识' },
    });
    const ai = useAiRecommendStore();

    ai.form.query = '想要一台 SUV';
    await ai.submit();

    expect(ai.status).toBe('error');
    expect(ai.errorMessage).toBe('请先登录或提供访客标识');
    expect(ai.items).toEqual([]);
  });

  it('重试复用上一次填写的需求，不清空表单', async () => {
    const mock = stubFetch({ items: [ITEM], message: 'ok', degraded: false, provider: 'rule' });
    const ai = useAiRecommendStore();

    ai.form.query = '想要一台 SUV';
    ai.form.budgetMaxWan = '25';
    await ai.submit();
    await ai.retry();

    expect(mock).toHaveBeenCalledTimes(2);
    expect(ai.form.query).toBe('想要一台 SUV');
    expect(bodyOf(mock).budgetMaxCents).toBe(25_000_000);
  });
});
