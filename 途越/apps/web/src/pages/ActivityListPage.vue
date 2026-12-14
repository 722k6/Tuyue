<script setup lang="ts">
import { onMounted } from 'vue';
import { TrackEventName, track } from '../analytics/track';
import ActivityCard from '../components/ActivityCard.vue';
import EmptyState from '../components/EmptyState.vue';
import LoadingSkeleton from '../components/LoadingSkeleton.vue';
import { useActivityStore } from '../features/activity/activity.store';

/**
 * 品牌活动列表（US-ACT-01 + US-UX-03）。
 *
 * 状态对齐其他前台页：加载 → 骨架屏，失败 → EmptyState(error)。
 * 「即将开始 / 进行中 / 已结束」三个分组始终渲染（e2e 依赖 [data-group] 容器常在），
 * 某个分组没有内容时在组内给空态提示，而不是整块消失。
 */
const activity = useActivityStore();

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

    <template v-else>
      <section class="activity-group" data-group="upcoming">
        <h2 class="activity-group__title">即将开始</h2>
        <div v-if="activity.upcoming.length > 0" class="activity-list">
          <ActivityCard
            v-for="item in activity.upcoming"
            :key="item.id"
            :activity="item"
            status="upcoming"
          />
        </div>
        <p v-else class="activity-group__empty">暂无即将开始的活动。</p>
      </section>

      <section class="activity-group" data-group="ongoing">
        <h2 class="activity-group__title">进行中</h2>
        <div v-if="activity.ongoing.length > 0" class="activity-list">
          <ActivityCard
            v-for="item in activity.ongoing"
            :key="item.id"
            :activity="item"
            status="ongoing"
          />
        </div>
        <p v-else class="activity-group__empty">暂无进行中的活动。</p>
      </section>

      <section class="activity-group" data-group="ended">
        <h2 class="activity-group__title">已结束</h2>
        <div v-if="activity.ended.length > 0" class="activity-list">
          <ActivityCard
            v-for="item in activity.ended"
            :key="item.id"
            :activity="item"
            status="ended"
          />
        </div>
        <p v-else class="activity-group__empty">暂无已结束的活动。</p>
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
  display: grid;
  gap: var(--space-2);
  max-width: 62ch;
}

.activity-list-page__lead {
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
}

.activity-group__title::before {
  content: '';
  width: 4px;
  height: 1em;
  border-radius: var(--radius-pill);
  background: var(--color-brand);
}

.activity-group__empty {
  font-size: var(--text-sm);
  color: var(--color-ink-muted);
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
