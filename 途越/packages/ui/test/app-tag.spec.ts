import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import AppTag from '../src/components/AppTag.vue';

describe('AppTag', () => {
  it('默认是中性色 + 浅底 + 中号', () => {
    const wrapper = mount(AppTag, { slots: { default: '汽油' } });

    expect(wrapper.text()).toBe('汽油');
    expect(wrapper.attributes('data-tone')).toBe('neutral');
    expect(wrapper.attributes('data-variant')).toBe('soft');
    expect(wrapper.classes()).toContain('app-tag--md');
  });

  it('tone 与 variant 都落到标记上，样式由 CSS 按标记取值', () => {
    const wrapper = mount(AppTag, {
      props: { tone: 'success', variant: 'solid', size: 'sm' },
      slots: { default: '已通过' },
    });

    expect(wrapper.attributes('data-tone')).toBe('success');
    expect(wrapper.attributes('data-variant')).toBe('solid');
    expect(wrapper.classes()).toContain('app-tag--sm');
  });

  it('渲染成行内元素，不会把整行撑开', () => {
    const wrapper = mount(AppTag, { slots: { default: '推荐' } });

    expect(wrapper.element.tagName).toBe('SPAN');
  });
});
