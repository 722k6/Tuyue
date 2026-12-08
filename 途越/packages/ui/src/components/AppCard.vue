<script setup lang="ts">
/**
 * 基础卡片（US-UX-01）。
 *
 * 车型卡、活动卡、经销商卡、后台指标卡本质是同一个东西：一块圆角面板，
 * 可选图片区、可选标题区、可选底部操作区。改版前它们各自实现了 4 遍，
 * 描边色、圆角、悬停位移都不一致（有的浮 2px、有的浮 4px、有的不浮）。
 *
 * `interactive` 只负责「看起来能点」的悬停与焦点反馈，真正的可点击元素
 * 仍然是卡片里的 <a> / <RouterLink>。把整块卡片做成 <div @click> 会让
 * 键盘用户和读屏用户都进不去，所以这里刻意不提供点击事件。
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
  --app-card-padding: var(--space-4);

  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid transparent;
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  transition:
    transform var(--duration-base) var(--ease-standard),
    box-shadow var(--duration-base) var(--ease-standard),
    border-color var(--duration-base) var(--ease-standard);
}

.app-card[data-padding='none'] {
  --app-card-padding: 0;
}

.app-card[data-padding='sm'] {
  --app-card-padding: var(--space-3);
}

.app-card[data-padding='lg'] {
  --app-card-padding: var(--space-5);
}

.app-card[data-variant='outlined'] {
  border-color: var(--color-line-soft);
  box-shadow: var(--shadow-sm);
}

.app-card[data-variant='elevated'] {
  border-color: transparent;
  box-shadow: var(--shadow-md);
}

.app-card[data-variant='interactive'] {
  border-color: var(--color-line-soft);
  box-shadow: var(--shadow-sm);
}

.app-card[data-variant='interactive']:hover,
.app-card[data-variant='interactive']:focus-within {
  transform: translateY(-2px);
  border-color: var(--color-brand-line);
  box-shadow: var(--shadow-md);
}

/* 键盘 Tab 到卡片里的链接时，整张卡片要给出可见反馈，而不是只有那个小链接 */
.app-card[data-variant='interactive']:focus-within {
  box-shadow:
    var(--shadow-md),
    var(--shadow-focus);
}

.app-card__media {
  position: relative;
  flex: none;
  background: var(--color-surface-muted);
}

/* 图片贴边时不再叠加内边距，否则卡片两侧会多出一圈白边 */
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
  .app-card[data-variant='interactive']:hover,
  .app-card[data-variant='interactive']:focus-within {
    transform: none;
  }
}
</style>
