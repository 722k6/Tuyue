<script setup lang="ts">
/**
 * 基础卡片（US-UX-01）——「旗舰展厅」视觉世界。
 *
 * 白色圆角展板：20px 圆角、冷银描边、柔和落影；interactive 卡片悬停时轻微上浮。
 * interactive 只负责视觉反馈，可点击元素仍是卡片里的 <a> / <RouterLink>。
 */
import type { CardPadding, CardVariant } from '../types';

withDefaults(
  defineProps<{
    variant?: CardVariant;
    padding?: CardPadding;
    /** 语义标签：列表项用 li，独立内容块用 article，普通容器用 div */
    tag?: 'div' | 'article' | 'section' | 'li';
  }>(),
  { variant: 'outlined', padding: 'md', tag: 'div' },
);
</script>

<template>
  <component :is="tag" class="app-card" :data-variant="variant" :data-padding="padding">
    <div v-if="$slots.media" class="app-card__media">
      <slot name="media" />
    </div>
    <header v-if="$slots.header" class="app-card__header">
      <slot name="header" />
    </header>
    <div class="app-card__body">
      <slot />
    </div>
    <footer v-if="$slots.footer" class="app-card__footer">
      <slot name="footer" />
    </footer>
  </component>
</template>

<style scoped>
.app-card {
  --app-card-padding: var(--space-5);

  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  transition:
    border-color var(--duration-base) var(--ease-standard),
    box-shadow var(--duration-base) var(--ease-standard),
    transform var(--duration-base) var(--ease-standard);
}

.app-card[data-padding='none'] {
  --app-card-padding: 0;
}

.app-card[data-padding='sm'] {
  --app-card-padding: var(--space-4);
}

.app-card[data-padding='lg'] {
  --app-card-padding: var(--space-6);
}

.app-card[data-variant='outlined'] {
  border-color: var(--color-line);
}

.app-card[data-variant='elevated'] {
  border-color: transparent;
  box-shadow: var(--shadow-md);
}

.app-card[data-variant='interactive'] {
  border-color: var(--color-line);
}

.app-card[data-variant='interactive']:hover {
  border-color: var(--color-line);
  box-shadow: var(--shadow-md);
  transform: translateY(-4px);
}

.app-card[data-variant='interactive']:focus-within {
  border-color: var(--color-accent);
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

/* 键盘 Tab 到卡片里的链接时，整张卡片给出可见反馈 */
.app-card[data-variant='interactive']:focus-within {
  box-shadow: var(--shadow-md);
}

.app-card__media {
  position: relative;
  flex: none;
  overflow: hidden;
  background: var(--color-hero-900);
}

.app-card__media > :deep(img),
.app-card__media > :deep(video) {
  display: block;
  width: 100%;
}

.app-card__header {
  padding: var(--app-card-padding) var(--app-card-padding) 0;
}

.app-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--app-card-padding);
}

.app-card__footer {
  padding: 0 var(--app-card-padding) var(--app-card-padding);
}

@media (prefers-reduced-motion: reduce) {
  .app-card[data-variant='interactive']:hover {
    transform: none;
  }
}
</style>
