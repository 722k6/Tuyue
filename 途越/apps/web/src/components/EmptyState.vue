<script setup lang="ts">
import { AppButton } from '@tuyue/ui';

/**
 * 空态 / 错误态占位。
 *
 * 一个组件覆盖两种情况：列表没数据、接口失败。差别只在文案和有没有「重试」按钮，
 * 拆成两个组件会让「加载失败」和「暂无内容」的视觉规范日后各走各的。
 */
withDefaults(
  defineProps<{
    title: string;
    description?: string;
    tone?: 'empty' | 'error';
    actionLabel?: string;
    /** 标题语义标签：默认 p，筛选空态等需要标题大纲时传 h2 */
    titleTag?: 'p' | 'h2' | 'h3';
  }>(),
  { description: '', tone: 'empty', actionLabel: '', titleTag: 'p' },
);

defineEmits<{ action: [] }>();
</script>

<template>
  <div class="empty-state" :data-tone="tone" role="status">
    <component :is="titleTag" class="empty-state__title">{{ title }}</component>
    <p v-if="description" class="empty-state__description">{{ description }}</p>
    <AppButton
      v-if="actionLabel"
      class="empty-state__action"
      variant="primary"
      @click="$emit('action')"
    >
      {{ actionLabel }}
    </AppButton>
  </div>
</template>

<style scoped>
.empty-state {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-8) var(--space-5);
  border: 1px dashed var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  text-align: center;
}

.empty-state[data-tone='error'] {
  border-color: var(--color-danger-line);
  background: var(--color-danger-soft);
}

.empty-state__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: var(--weight-bold);
  color: var(--color-ink);
}

.empty-state[data-tone='error'] .empty-state__title {
  color: var(--color-danger-strong);
}

.empty-state__description {
  margin: 0;
  max-width: 42ch;
  font-size: var(--text-base);
  color: var(--color-ink-soft);
}

.empty-state__action {
  margin-top: var(--space-3);
}
</style>
