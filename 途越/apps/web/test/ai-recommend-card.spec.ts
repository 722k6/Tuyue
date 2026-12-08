// @vitest-environment jsdom
import { EnergyType, PublishStatus, type AiRecommendItem } from '@tuyue/contracts';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import AiRecommendCard from '../src/features/ai/AiRecommendCard.vue';

const BASE: AiRecommendItem = {
  car: {
    id: 'ty-suv-001',
    name: '途越远行',
    series: '远行系列',
    energyType: EnergyType.GASOLINE,
    tagline: '从容应对每一段旅程',
    thumbnailUrl: '',
    priceMinCents: 18_990_000,
    priceMaxCents: 23_990_000,
    publishStatus: PublishStatus.PUBLISHED,
  },
  score: 92,
  reasons: [
    { dimension: 'power', label: '动力', detail: '185kW · 8.1s 破百', score: 82 },
    { dimension: 'consumption', label: '能耗', detail: '油耗 7.2L/100km', score: 82 },
    { dimension: 'space', label: '空间', detail: '轴距 2900mm · 5 座', score: 90 },
    { dimension: 'price', label: '价格', detail: '18.99-23.99 万 · 在预算内', score: 92 },
  ],
};

function tags(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.reason-tag');
}

describe('AiRecommendCard 推荐卡片', () => {
  it('渲染车型信息、排名与匹配度', () => {
    const wrapper = mount(AiRecommendCard, { props: { item: BASE, rank: 2 } });

    expect(wrapper.text()).toContain('途越远行');
    expect(wrapper.text()).toContain('远行系列');
    expect(wrapper.text()).toContain('18.99–23.99 万');
    expect(wrapper.find('.ai-card__rank').text()).toContain('推荐 2');
    expect(wrapper.find('.ai-card__score').text()).toContain('92');
  });

  it('四维理由齐全时四个标签全部有内容，不出现待补充', () => {
    const wrapper = mount(AiRecommendCard, { props: { item: BASE, rank: 1 } });

    expect(tags(wrapper)).toHaveLength(4);
    expect(tags(wrapper).some((tag) => tag.text().includes('待补充'))).toBe(false);
    expect(wrapper.text()).toContain('185kW · 8.1s 破百');
    expect(wrapper.find('.ai-card__reasons-title').text()).toBe('推荐理由');
  });

  it('接口少给一维时该维占位「待补充」，其余维度不受影响', () => {
    const item: AiRecommendItem = {
      ...BASE,
      reasons: (BASE.reasons ?? []).filter((reason) => reason.dimension !== 'consumption'),
    };
    const wrapper = mount(AiRecommendCard, { props: { item, rank: 1 } });

    const slots = tags(wrapper);
    expect(slots).toHaveLength(4);
    const missing = slots.find((tag) => tag.attributes('data-dimension') === 'consumption');
    expect(missing?.text()).toContain('能耗');
    expect(missing?.text()).toContain('待补充');
    expect(slots.find((tag) => tag.attributes('data-dimension') === 'power')?.text()).toContain(
      '185kW',
    );
  });

  it('reasons 整个字段缺失（老接口）时四格全部占位，不报错', () => {
    const item: AiRecommendItem = { car: BASE.car, score: 80 };
    const wrapper = mount(AiRecommendCard, { props: { item, rank: 3 } });

    expect(tags(wrapper)).toHaveLength(4);
    expect(tags(wrapper).every((tag) => tag.attributes('data-tone') === 'missing')).toBe(true);
  });

  it('匹配度按三档着色', () => {
    const high = mount(AiRecommendCard, { props: { item: BASE, rank: 1 } });
    const low = mount(AiRecommendCard, { props: { item: { ...BASE, score: 61 }, rank: 1 } });

    expect(high.find('.ai-card__score').attributes('data-tone')).toBe('high');
    expect(low.find('.ai-card__score').attributes('data-tone')).toBe('low');
  });

  it('缩略图为空时降级为系列色块，不出破图', () => {
    const wrapper = mount(AiRecommendCard, { props: { item: BASE, rank: 1 } });

    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.find('.ai-card__image--fallback').text()).toBe('远行系列');
  });
});
