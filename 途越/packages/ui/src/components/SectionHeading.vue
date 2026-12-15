<script setup lang="ts">
/**
 * 分区标题（US-UX-01）——「旗舰展厅」视觉世界。
 *
 * 区块抬头保留「标题 + 说明 + 右侧动作」，不再压线；
 * eyebrow 属性仅为旧调用保留，应用内不再传入。
 * level 决定渲染成 h1–h4，默认 h2。
 */
import { computed } from 'vue';
import type { HeadingAlign, HeadingLevel } from '../types';

const props = withDefaults(
  defineProps<{
    eyebrow?: string;
    title: string;
    description?: string;
    level?: HeadingLevel;
    align?: HeadingAlign;
  }>(),
  { eyebrow: '', description: '', level: 2, align: 'left' },
);

const headingTag = computed(() => `h${props.level}` as const);
</script>

<template>
  <div class="section-heading" :data-align="align">
    <div class="section-heading__text">
      <p v-if="eyebrow || $slots.eyebrow" class="eyebrow">
        <slot name="eyebrow">{{ eyebrow }}</slot>
      </p>
      <component :is="headingTag" class="section-heading__title">{{ title }}</component>
      <p v-if="description" class="section-heading__description">{{ description }}</p>
      <slot />
    </div>
    <div v-if="$slots.action" class="section-heading__action">
      <slot name="action" />
    </div>
  </div>
</template>

<style scoped>
.section-heading {
  display: flex;
  gap: var(--space-4);
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: var(--space-5);
}

.section-heading[data-align='center'] {
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.section-heading__text {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  max-width: 62ch;
}

.section-heading__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(var(--text-xl), 2.4vw, var(--text-2xl));
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
  letter-spacing: var(--tracking-tight);
  color: var(--color-ink);
}

.section-heading__description {
  margin: 0;
  font-size: var(--text-sm);
  line-height: var(--leading-relaxed);
  color: var(--color-ink-muted);
}

.section-heading .eyebrow {
  font-size: var(--text-xs);
  color: var(--color-ink-muted);
}

.section-heading__action {
  display: flex;
  flex: none;
  gap: var(--space-2);
  align-items: center;
}

@media (max-width: 640px) {
  .section-heading {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-3);
  }

  .section-heading[data-align='center'] {
    align-items: center;
  }

  .section-heading__title {
    font-size: var(--text-xl);
  }
}
</style>
