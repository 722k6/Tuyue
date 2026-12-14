<script setup lang="ts">
/**
 * 分区标题（US-UX-01）。
 *
 * 官网每个区块都要「小标签 + 大标题 + 一句说明 + 右侧操作入口」这一套。
 * 改版前每页各写一遍：有的区块缺 eyebrow，有的说明文字用了 13px、有的 14px，
 * 有的把「查看全部」放在标题右侧、有的放在底部。
 *
 * level 决定渲染成 h1–h4。默认 h2 是因为页面级 h1 归页面自己（一个页面只该有一个 h1），
 * 区块标题从 h2 起算，读屏用户的标题大纲才是平的，而不是一堆 h3 挂在没有 h2 的地方。
 */
import { computed } from 'vue';
import type { HeadingAlign, HeadingLevel } from '../types';

const props = withDefaults(
  defineProps<{
    /** 大写小标签，如 ALL MODELS / DEALER NETWORK */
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
  font-size: var(--text-xl);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-snug);
  letter-spacing: var(--tracking-tight);
  color: var(--color-ink);
}

.section-heading__description {
  margin: 0;
  font-size: var(--text-base);
  line-height: var(--leading-relaxed);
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
    font-size: var(--text-lg);
  }
}
</style>
