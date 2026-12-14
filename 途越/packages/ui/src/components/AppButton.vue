<script setup lang="ts">
/**
 * 基础按钮（US-UX-01）。
 *
 * 存在的理由：改版前每个页面各写一个 `.xxx__action`，主色按钮的高度在 32/36/40
 * 之间随机，悬停色有的加深有的变浅，危险操作还借用了主色按钮的样式。
 * 这里把「变体 × 尺寸」收敛成固定组合，页面只选组合，不再自己写颜色。
 *
 * 只渲染 <button>：需要跳转时用 RouterLink 包一层按钮，而不是给按钮加 href ——
 * 带 href 的 <button> 既不是链接也不是按钮，键盘和读屏都会读错。
 */
import { computed, useSlots } from 'vue';
import type { ButtonVariant, ControlSize } from '../types';

const props = withDefaults(
  defineProps<{
    /** 视觉变体：主操作 / 次操作 / 无底操作 / 危险操作 / 纯文字 */
    variant?: ButtonVariant;
    size?: ControlSize;
    /** 原生 type，表单里的提交按钮必须传 submit */
    nativeType?: 'button' | 'submit' | 'reset';
    disabled?: boolean;
    /** 加载中：禁用点击并显示转圈，用于防重复提交 */
    loading?: boolean;
    /** 占满父容器宽度，移动端表单常用 */
    block?: boolean;
  }>(),
  {
    variant: 'primary',
    size: 'md',
    nativeType: 'button',
    disabled: false,
    loading: false,
    block: false,
  },
);

const slots = useSlots();

/** 加载中也要禁掉点击，否则连点会重复提交 —— 这是 loading 和 disabled 唯一的区别。 */
const isInert = computed(() => props.disabled || props.loading);
</script>

<template>
  <button
    :type="nativeType"
    class="app-button"
    :class="[`app-button--${size}`, { 'app-button--block': block }]"
    :data-variant="variant"
    :data-loading="loading ? 'true' : undefined"
    :disabled="isInert"
    :aria-busy="loading ? 'true' : undefined"
  >
    <span v-if="loading" class="app-button__spinner" aria-hidden="true" />
    <span v-else-if="slots.icon" class="app-button__icon" aria-hidden="true">
      <slot name="icon" />
    </span>
    <span class="app-button__label"><slot /></span>
  </button>
</template>

<style scoped>
.app-button {
  --app-button-height: 36px;
  --app-button-padding: var(--space-4);
  --app-button-font: var(--text-base);

  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  justify-content: center;
  height: var(--app-button-height);
  padding: 0 var(--app-button-padding);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  font-family: inherit;
  font-size: var(--app-button-font);
  font-weight: var(--weight-medium);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-standard),
    border-color var(--duration-fast) var(--ease-standard),
    color var(--duration-fast) var(--ease-standard),
    box-shadow var(--duration-fast) var(--ease-standard);
}

.app-button--sm {
  --app-button-height: 30px;
  --app-button-padding: var(--space-3);
  --app-button-font: var(--text-sm);
}

.app-button--lg {
  --app-button-height: 44px;
  --app-button-padding: var(--space-5);
  --app-button-font: var(--text-md);
}

.app-button--block {
  display: flex;
  width: 100%;
}

/* 焦点环走阴影而不是 outline：实心按钮上 outline 会和背景糊在一起 */
.app-button:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus);
}

.app-button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

/* 加载中保留原色但降到 0.75：完全灰掉会让人以为按钮失效，而不是正在提交 */
.app-button[data-loading='true'] {
  cursor: progress;
  opacity: 0.75;
}

.app-button[data-variant='primary'] {
  background: var(--color-brand);
  color: var(--color-ink-inverse);
}

.app-button[data-variant='primary']:hover:not(:disabled) {
  background: var(--color-brand-strong);
}

.app-button[data-variant='secondary'] {
  border-color: var(--color-brand-line);
  background: var(--color-surface);
  color: var(--color-brand);
}

.app-button[data-variant='secondary']:hover:not(:disabled) {
  border-color: var(--color-brand);
  background: var(--color-brand-soft);
}

.app-button[data-variant='ghost'] {
  background: transparent;
  color: var(--color-ink-soft);
}

.app-button[data-variant='ghost']:hover:not(:disabled) {
  background: var(--color-surface-muted);
  color: var(--color-ink);
}

.app-button[data-variant='danger'] {
  background: var(--color-danger);
  color: var(--color-ink-inverse);
}

.app-button[data-variant='danger']:hover:not(:disabled) {
  background: var(--color-danger-strong);
}

.app-button[data-variant='link'] {
  height: auto;
  padding: 0;
  background: transparent;
  color: var(--color-brand);
}

.app-button[data-variant='link']:hover:not(:disabled) {
  color: var(--color-brand-strong);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.app-button__icon,
.app-button__spinner {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 1em;
  height: 1em;
}

.app-button__spinner {
  border: 2px solid currentcolor;
  border-top-color: transparent;
  border-radius: var(--radius-pill);
  animation: app-button-spin 0.7s linear infinite;
}

@keyframes app-button-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-button__spinner {
    animation-duration: 1.4s;
  }
}
</style>
