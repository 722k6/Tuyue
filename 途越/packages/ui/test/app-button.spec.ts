import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import AppButton from '../src/components/AppButton.vue';

/**
 * AppButton 的行为契约。
 *
 * 重点不在「渲染出文字」，而在几个容易回退的点：
 * 默认 type 必须是 button（否则放在表单里会意外提交）、
 * loading 必须真正挡住点击（只转圈不禁用等于没防重复提交）。
 */
describe('AppButton', () => {
  it('默认渲染为主色、中号、type=button', () => {
    const wrapper = mount(AppButton, { slots: { default: '保存' } });

    expect(wrapper.text()).toBe('保存');
    expect(wrapper.attributes('data-variant')).toBe('primary');
    expect(wrapper.classes()).toContain('app-button--md');
    expect(wrapper.attributes('type')).toBe('button');
  });

  it('按 variant 与 size 输出对应标记', () => {
    const wrapper = mount(AppButton, {
      props: { variant: 'danger', size: 'lg' },
      slots: { default: '删除' },
    });

    expect(wrapper.attributes('data-variant')).toBe('danger');
    expect(wrapper.classes()).toContain('app-button--lg');
  });

  it('block 占满一行', () => {
    const wrapper = mount(AppButton, { props: { block: true }, slots: { default: '提交' } });

    expect(wrapper.classes()).toContain('app-button--block');
  });

  it('disabled 时不触发 click', async () => {
    const wrapper = mount(AppButton, { props: { disabled: true }, slots: { default: '禁用' } });

    await wrapper.trigger('click');

    expect(wrapper.attributes('disabled')).toBeDefined();
    expect(wrapper.emitted('click')).toBeUndefined();
  });

  it('loading 时禁用点击、标记 aria-busy 并显示转圈', async () => {
    const wrapper = mount(AppButton, { props: { loading: true }, slots: { default: '提交中' } });

    await wrapper.trigger('click');

    expect(wrapper.attributes('disabled')).toBeDefined();
    expect(wrapper.attributes('aria-busy')).toBe('true');
    expect(wrapper.attributes('data-loading')).toBe('true');
    expect(wrapper.find('.app-button__spinner').exists()).toBe(true);
    expect(wrapper.emitted('click')).toBeUndefined();
  });

  it('表单提交按钮用 nativeType 透传到原生 type', () => {
    const wrapper = mount(AppButton, {
      props: { nativeType: 'submit' },
      slots: { default: '登录' },
    });

    expect(wrapper.attributes('type')).toBe('submit');
  });
});
