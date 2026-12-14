<script setup lang="ts">
import type { CarSummary } from '@tuyue/contracts';
import type { LoadStatus } from '../shared/load-status';
import CarCard from './CarCard.vue';
import EmptyState from './EmptyState.vue';
import LoadingSkeleton from './LoadingSkeleton.vue';

/**
 * 首页热门车型（US-UX-02）。
 *
 * 只负责把「加载中 / 失败 / 没有在售车 / 有数据」四种状态画清楚，
 * 数据来源与排序都在 useHomeStore 里，页面不再重复判空。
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
      <div>
        <p class="eyebrow">POPULAR</p>
        <h2 id="home-popular-title">热门车型</h2>
      </div>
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
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-5);
}

.section__head .eyebrow {
  margin: 0 0 var(--space-1);
  font-size: 12px;
  font-weight: 600;
}

.section__head h2 {
  margin: 0;
  font-size: clamp(1.35rem, 2.4vw, 1.75rem);
}

.section__more {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding-bottom: 2px;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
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
