<script setup lang="ts">
/**
 * 基础标签（US-UX-01）。
 *
 * 车型能源类型、推荐角标、活动状态、后台审核结果 —— 这些「一小块带色的字」
 * 改版前有五六种实现：有的 11px、有的 12px，有的圆角 4px、有的直接胶囊，
 * 同一个「推荐」在列表页和详情页颜色还不一样。
 *
 * 用色调（tone）× 样式（variant）两个维度收敛：
 * - soft：默认，浅底深字，信息密度高的列表里最不抢眼
 * - solid：实底白字，只给「推荐」「进行中」这类需要跳出来的状态
 * - outline：描边，用在表格、详情页参数区
 */
import type { ControlSize, TagTone, TagVariant } from '../types';

withDefaults(
  defineProps<{
    tone?: TagTone;
    variant?: TagVariant;
    size?: ControlSize;
  }>(),
  { tone: 'neutral', variant: 'soft', size: 'md' },
);
</script>

<template>
  <span
    class="app-tag"
    :class="`app-tag--${size}`"
    :data-tone="tone"
    :data-variant="variant"
  >
    <slot />
  </span>
</template>

<style scoped>
/*
 * 每个色调只声明三个变量（前景 / 底色 / 描边），三种 variant 复用它们。
 * 这样加一个色调是加三行，而不是再加三条规则。
 */
.app-tag[data-tone='brand'] {
  --app-tag-fg: var(--color-brand-700);
  --app-tag-bg: var(--color-brand-50);
  --app-tag-line: var(--color-brand-line);
  --app-tag-solid: var(--color-brand);
}

.app-tag[data-tone='accent'] {
  --app-tag-fg: #146a60;
  --app-tag-bg: #eafaf7;
  --app-tag-line: var(--color-accent-300);
  --app-tag-solid: var(--color-accent-strong);
}

.app-tag[data-tone='neutral'] {
  --app-tag-fg: var(--color-ink-soft);
  --app-tag-bg: var(--color-surface-muted);
  --app-tag-line: var(--color-line);
  --app-tag-solid: var(--color-neutral-600);
}

.app-tag[data-tone='success'] {
  --app-tag-fg: #14603a;
  --app-tag-bg: var(--color-success-soft);
  --app-tag-line: var(--color-success-line);
  --app-tag-solid: var(--color-success);
}

.app-tag[data-tone='warning'] {
  --app-tag-fg: #7a4a00;
  --app-tag-bg: var(--color-warning-soft);
  --app-tag-line: var(--color-warning-line);
  --app-tag-solid: var(--color-warning);
}

.app-tag[data-tone='danger'] {
  --app-tag-fg: var(--color-danger);
  --app-tag-bg: var(--color-danger-soft);
  --app-tag-line: var(--color-danger-line);
  --app-tag-solid: var(--color-danger);
}

.app-tag {
  display: inline-flex;
  gap: var(--space-1);
  align-items: center;
  height: 22px;
  padding: 0 var(--space-2);
  border: 1px solid transparent;
  border-radius: var(--radius-xs);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  line-height: 1;
  white-space: nowrap;
}

.app-tag--sm {
  height: 18px;
  padding: 0 var(--space-1);
  font-size: var(--text-2xs);
}

.app-tag--lg {
  height: 26px;
  padding: 0 var(--space-3);
  font-size: var(--text-sm);
}

.app-tag[data-variant='soft'] {
  background: var(--app-tag-bg);
  color: var(--app-tag-fg);
}

.app-tag[data-variant='solid'] {
  background: var(--app-tag-solid);
  color: var(--color-ink-inverse);
}

.app-tag[data-variant='outline'] {
  border-color: var(--app-tag-line);
  background: transparent;
  color: var(--app-tag-fg);
}
</style>
