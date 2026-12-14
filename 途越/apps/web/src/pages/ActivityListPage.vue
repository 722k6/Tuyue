<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { TrackEventName, track } from '../analytics/track';
import ActivityCard from '../components/ActivityCard.vue';
import EmptyState from '../components/EmptyState.vue';
import LoadingSkeleton from '../components/LoadingSkeleton.vue';
import { useActivityStore } from '../features/activity/activity.store';

/**
 * 品牌活动列表（US-ACT-01 + US-UX-03）。
 *
 * 状态与其他前台页保持一致：加载 → 骨架屏，失败 → EmptyState(error)，
 * 全部活动为空 → EmptyState 空态；正常时按「进行中 / 已结束」分组渲染卡片。
 */
const activity = useActivityStore();

const isEmpty = computed(
  () => activity.current.length === 0 && activity.ended.length === 0,
);

async function reload(): Promise<void> {
  await track(TrackEventName.PAGE_VIEW, { page: 'activities' });
  await activity.load();
}

onMounted(reload);
</script>

<template>
  <section class="activity-list-page">
    <header class="activity-list-page__head">
      <p class="eyebrow">BRAND EVENTS</p>
      <h1>品牌活动</h1>
      <p class="activity-list-page__lead">
        了解途越最新的线下体验日、车主活动与限时优惠，看看哪一场离你最近。
      </p>
    </header>

    <LoadingSkeleton
      v-if="activity.status === 'idle' || activity.status === 'loading'"
      :count="3"
    />

    <EmptyState
      v-else-if="activity.status === 'error'"
      tone="error"
      title="活动加载失败"
      description="活动信息暂时取不到，请稍后重试。"
      action-label="重新加载"
      @action="reload"
    />

    <EmptyState
      v-else-if="isEmpty"
      title="暂无活动"
      description="品牌活动正在筹备中，稍后再来看看吧。"
      action-label="刷新"
      @action="reload"
    />

    <template v-else>
      <section v-if="activity.current.length > 0" class="activity-group" data-group="ongoing">
        <h2 class="activity-group__title">进行中</h2>
        <div class="activity-list">
          <ActivityCard v-for="item in activity.current" :key="item.id" :activity="item" />
        </div>
      </section>

      <section v-if="activity.ended.length > 0" class="activity-group" data-group="ended">
        <h2 class="activity-group__title">已结束</h2>
        <div class="activity-list">
          <ActivityCard
            v-for="item in activity.ended"
            :key="item.id"
            :activity="item"
            ended
          />
        </div>
      </section>
    </template>
  </section>
</template>

<style scoped>
.activity-list-page {
  display: grid;
  gap: var(--space-6);
}

.activity-list-page__head {
  max-width: 62ch;
}

.activity-list-page__lead {
  margin: 0;
  color: var(--color-ink-muted);
}

.activity-group {
  display: grid;
  gap: var(--space-4);
}

.activity-group__title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  font-size: 18px;
}

.activity-group__title::before {
  content: '';
  width: 4px;
  height: 1em;
  border-radius: var(--radius-pill);
  background: var(--color-brand);
}

.activity-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: var(--space-4);
}

@media (max-width: 640px) {
  .activity-list {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
