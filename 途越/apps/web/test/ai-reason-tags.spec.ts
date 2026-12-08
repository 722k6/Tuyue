import type { AiRecommendReason } from '@tuyue/contracts';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import AiReasonTags from '../src/features/ai/AiReasonTags.vue';

const FULL: AiRecommendReason[] = [
  { dimension: 'power', label: '动力', detail: '200kW · 5.9s 破百', score: 92 },
  { dimension: 'consumption', label: '能耗', detail: 'CLTC 620km 续航', score: 90 },
  { dimension: 'space', label: '空间', detail: '轴距 2900mm · 5 座', score: 84 },
  { dimension: 'price', label: '价格', detail: '21.99-27.99 万 · 在预算内', score: 72 },
];

function tags(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.reason-tag');
}

describe('AiReasonTags 推荐理由标签', () => {
  it('四维齐全时按 动力→能耗→空间→价格 顺序渲染', () => {
    const wrapper = mount(AiReasonTags, { props: { reasons: FULL } });

    expect(tags(wrapper).map((tag) => tag.attributes('data-dimension'))).toEqual([
      'power',
      'consumption',
      'space',
      'price',
    ]);
    expect(tags(wrapper).map((tag) => tag.find('.reason-tag__label').text())).toEqual([
      '动力',
      '能耗',
      '空间',
      '价格',
    ]);
    expect(tags(wrapper)[1]?.text()).toContain('CLTC 620km 续航');
    expect(tags(wrapper).some((tag) => tag.text().includes('待补充'))).toBe(false);
  });

  it('分数映射到标签强弱', () => {
    const wrapper = mount(AiReasonTags, { props: { reasons: FULL } });

    expect(tags(wrapper).map((tag) => tag.attributes('data-tone'))).toEqual([
      'strong',
      'strong',
      'normal',
      'normal',
    ]);
  });

  it('缺少某一维时该维占位「待补充」，位置不塌陷', () => {
    const reasons = FULL.filter((reason) => reason.dimension !== 'consumption');
    const wrapper = mount(AiReasonTags, { props: { reasons } });

    const slots = tags(wrapper);
    expect(slots).toHaveLength(4);
    const missing = slots.find((tag) => tag.attributes('data-dimension') === 'consumption');
    expect(missing?.attributes('data-tone')).toBe('missing');
    expect(missing?.text()).toContain('能耗');
    expect(missing?.text()).toContain('待补充');
  });

  it('完全拿不到理由时四格全部占位', () => {
    const wrapper = mount(AiReasonTags);

    expect(tags(wrapper)).toHaveLength(4);
    expect(tags(wrapper).every((tag) => tag.attributes('data-tone') === 'missing')).toBe(true);
  });
});
