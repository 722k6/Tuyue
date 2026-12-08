import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import SectionHeading from '../src/components/SectionHeading.vue';

describe('SectionHeading', () => {
  it('默认渲染 h2，不输出空的 eyebrow 与说明', () => {
    const wrapper = mount(SectionHeading, { props: { title: '热门车型' } });

    expect(wrapper.find('h2').text()).toBe('热门车型');
    expect(wrapper.find('.eyebrow').exists()).toBe(false);
    expect(wrapper.find('.section-heading__description').exists()).toBe(false);
  });

  it('level 决定标题层级，读屏的标题大纲才不会被压平', () => {
    const wrapper = mount(SectionHeading, { props: { title: '车型参数', level: 3 } });

    expect(wrapper.find('h3').exists()).toBe(true);
    expect(wrapper.find('h2').exists()).toBe(false);
  });

  it('渲染 eyebrow、说明与右侧操作插槽', () => {
    const wrapper = mount(SectionHeading, {
      props: { eyebrow: 'ALL MODELS', title: '全部车型', description: '共 12 台在售车型' },
      slots: { action: '<button type="button">查看全部</button>' },
    });

    expect(wrapper.find('.eyebrow').text()).toBe('ALL MODELS');
    expect(wrapper.find('.section-heading__description').text()).toBe('共 12 台在售车型');
    expect(wrapper.find('.section-heading__action button').exists()).toBe(true);
  });

  it('align=center 时输出居中标记', () => {
    const wrapper = mount(SectionHeading, { props: { title: '品牌活动', align: 'center' } });

    expect(wrapper.attributes('data-align')).toBe('center');
  });
});
