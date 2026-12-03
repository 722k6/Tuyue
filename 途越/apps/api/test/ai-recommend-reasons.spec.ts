import type { AiRecommendReason, CarDetail } from '@tuyue/contracts';
import { describe, expect, it } from 'vitest';
import { carRepository } from '../src/car-repository.js';
import { buildRecommendReasons, formatWan } from '../src/ai/recommend-reasons.js';

function carById(id: string): CarDetail {
  const car = carRepository.listPublishedDetails().find((item) => item.id === id);
  if (!car) throw new Error(`fixture 缺少车型 ${id}`);
  return car;
}

function dimensions(reasons: AiRecommendReason[]): string[] {
  return reasons.map((reason) => reason.dimension);
}

describe('US-AI-02 推荐理由四维生成', () => {
  it('纯电车型四维齐全且顺序固定为 动力→能耗→空间→价格', () => {
    const reasons = buildRecommendReasons(carById('ty-ev-001'));

    expect(dimensions(reasons)).toEqual(['power', 'consumption', 'space', 'price']);
    expect(reasons.map((reason) => reason.label)).toEqual(['动力', '能耗', '空间', '价格']);

    const [power, consumption, space, price] = reasons;
    expect(power?.detail).toBe('200kW · 5.9s 破百');
    expect(consumption?.detail).toBe('CLTC 620km 续航');
    expect(space?.detail).toBe('轴距 2900mm · 5 座');
    expect(price?.detail).toBe('21.99-27.99 万');

    for (const reason of reasons) {
      expect(reason.score).toBeGreaterThan(0);
      expect(reason.score).toBeLessThanOrEqual(100);
      expect(reason.detail).not.toContain('NaN');
      expect(reason.detail).not.toContain('undefined');
    }
  });

  it('混动车型的能耗维度取综合续航', () => {
    const reasons = buildRecommendReasons(carById('ty-hybrid-001'));
    const consumption = reasons.find((reason) => reason.dimension === 'consumption');

    expect(consumption?.detail).toBe('综合续航 1200km');
  });

  it('燃油车没有油耗参数时不编造，能耗维度直接缺失（前台占位）', () => {
    const reasons = buildRecommendReasons(carById('ty-suv-001'));

    expect(dimensions(reasons)).toEqual(['power', 'space', 'price']);
    expect(dimensions(reasons)).not.toContain('consumption');
  });

  it('参数全缺的车型只剩价格一维，不抛错', () => {
    const bare: CarDetail = { ...carById('ty-suv-001'), parameters: [] };
    const reasons = buildRecommendReasons(bare);

    expect(dimensions(reasons)).toEqual(['price']);
    expect(reasons[0]?.score).toBe(72);
  });

  it('预算完全覆盖时价格维度标记「在预算内」', () => {
    const car = carById('ty-ev-001');
    const reasons = buildRecommendReasons(car, { minCents: 20_000_000, maxCents: 30_000_000 });
    const price = reasons.find((reason) => reason.dimension === 'price');

    expect(price?.detail).toBe('21.99-27.99 万 · 在预算内');
    expect(price?.score).toBe(92);
  });

  it('只有一侧覆盖时标记「贴近预算」', () => {
    const car = carById('ty-ev-001');
    const reasons = buildRecommendReasons(car, { maxCents: 25_000_000 });
    const price = reasons.find((reason) => reason.dimension === 'price');

    expect(price?.detail).toBe('21.99-27.99 万 · 贴近预算');
    expect(price?.score).toBe(84);
  });

  it('万元文案去掉多余的零', () => {
    expect(formatWan(20_000_000)).toBe('20');
    expect(formatWan(19_980_000)).toBe('19.98');
    expect(formatWan(18_500_000)).toBe('18.5');
  });
});
