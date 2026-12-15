<script setup lang="ts">
import type { CarSummary } from '@tuyue/contracts';
import type { LoadStatus } from '../shared/load-status';
import CarCard from './CarCard.vue';
import EmptyState from './EmptyState.vue';
import LoadingSkeleton from './LoadingSkeleton.vue';

/**
 * 首页热门车型（US-UX-02）——「旗舰展厅」视觉世界。
 * 只负责把「加载中 / 失败 / 没有在售车 / 有数据」四种状态画清楚。
 */
defineProps<{
  cars: CarSummary[];
  status: LoadStatus;
  errorMessage: string;
}>();

defineEmits<{ retry: [] }>();
</script>

<template>
  <section class="section" aria-labelledby="home-popular-title">
    <header class="section__head">
      <h2 id="home-popular-title">热门车型</h2>
      <RouterLink to="/cars" class="section__more">
        全部车型
        <span aria-hidden="true">→</span>
      </RouterLink>
    </header>

    <LoadingSkeleton v-if="status === 'idle' || status === 'loading'" :count="3" />

    <EmptyState
      v-else-if="status === 'error'"
      tone="error"
      title="热门车型加载失败"
      :description="errorMessage"
      action-label="重新加载"
      @action="$emit('retry')"
    />

    <EmptyState
      v-else-if="cars.length === 0"
      title="暂无在售车型"
      description="车型资料正在整理中，可以先看看品牌活动，或稍后再来。"
      action-label="刷新"
      @action="$emit('retry')"
    />

    <div v-else class="popular-grid">
      <CarCard v-for="car in cars" :key="car.id" :car="car" />
    </div>
  </section>
</template>

<style scoped>
.section__head {
  display: flex;
  gap: var(--space-4);
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-5);
}

.section__head h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(var(--text-xl), 2.8vw, var(--text-2xl));
}

.section__more {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  justify-content: center;
  height: 40px;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-ink);
  white-space: nowrap;
  transition:
    border-color var(--duration-fast) var(--ease-standard),
    box-shadow var(--duration-fast) var(--ease-standard);
}

.section__more span {
  color: var(--color-accent);
}

.section__more:hover {
  border-color: var(--color-ink);
  box-shadow: var(--shadow-md);
  color: var(--color-ink);
}

.popular-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-5);
}

@media (max-width: 1023px) {
  .popular-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-4);
  }
}

@media (max-width: 640px) {
  .popular-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
