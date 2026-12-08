import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import AppCard from '../src/components/AppCard.vue';

describe('AppCard', () => {
  it('默认渲染为 div + 描边 + 中号内边距', () => {
    const wrapper = mount(AppCard, { slots: { default: '内容' } });

    expect(wrapper.element.tagName).toBe('DIV');
    expect(wrapper.attributes('data-variant')).toBe('outlined');
    expect(wrapper.attributes('data-padding')).toBe('md');
  });

  it('tag 决定语义标签，列表里应渲染成 li', () => {
    const wrapper = mount(AppCard, { props: { tag: 'li' }, slots: { default: '内容' } });

    expect(wrapper.element.tagName).toBe('LI');
  });

  it('只有传了对应插槽才渲染图片区 / 标题区 / 底部区', () => {
    const bare = mount(AppCard, { slots: { default: '只有正文' } });
    expect(bare.find('.app-card__media').exists()).toBe(false);
    expect(bare.find('.app-card__header').exists()).toBe(false);
    expect(bare.find('.app-card__footer').exists()).toBe(false);

    const full = mount(AppCard, {
      slots: {
        media: '<img src="/mock/cars/ty-suv-001.webp" alt="" />',
        header: '标题',
        default: '正文',
        footer: '操作',
      },
    });
    expect(full.find('.app-card__media').exists()).toBe(true);
    expect(full.find('.app-card__header').text()).toBe('标题');
    expect(full.find('.app-card__footer').text()).toBe('操作');
  });

  it('interactive 卡片不带点击事件，可点击元素由卡片内的链接承担', () => {
    const wrapper = mount(AppCard, {
      props: { variant: 'interactive' },
      slots: { default: '<a href="/cars">查看车型</a>' },
    });

    expect(wrapper.attributes('data-variant')).toBe('interactive');
    expect(wrapper.attributes('role')).toBeUndefined();
    expect(wrapper.find('a').exists()).toBe(true);
  });
});
