<script setup lang="ts">
/**
 * 基础标签（US-UX-01）——「旗舰展厅」视觉世界。
 *
 * 胶囊标签：小圆角、浅色底，solid 只给需要跳出来的状态；
 * 每个实底色的白字对比度 ≥ 4.5:1。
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
  <span class="app-tag" :class="`app-tag--${size}`" :data-tone="tone" :data-variant="variant">
    <slot />
  </span>
</template>

<style scoped>
.app-tag[data-tone='brand'] {
  --app-tag-fg: var(--color-brand-700);
  --app-tag-bg: var(--color-brand-50);
  --app-tag-line: var(--color-brand-200);
  --app-tag-solid: var(--color-brand-600);
}

.app-tag[data-tone='accent'] {
  --app-tag-fg: var(--color-accent-strong);
  --app-tag-bg: var(--color-accent-100);
  --app-tag-line: var(--color-accent-200);
  --app-tag-solid: var(--color-accent);
}

.app-tag[data-tone='neutral'] {
  --app-tag-fg: var(--color-ink-soft);
  --app-tag-bg: var(--color-surface-muted);
  --app-tag-line: var(--color-line);
  --app-tag-solid: var(--color-neutral-600);
}

.app-tag[data-tone='success'] {
  --app-tag-fg: var(--color-success);
  --app-tag-bg: var(--color-success-soft);
  --app-tag-line: var(--color-success-line);
  --app-tag-solid: var(--color-success);
}

.app-tag[data-tone='warning'] {
  --app-tag-fg: var(--color-warning);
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
  height: 24px;
  padding: 0 var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  line-height: 1;
  white-space: nowrap;
}

.app-tag--sm {
  height: 22px;
  padding: 0 var(--space-2);
  font-size: var(--text-2xs);
}

.app-tag--lg {
  height: 28px;
  padding: 0 var(--space-4);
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
