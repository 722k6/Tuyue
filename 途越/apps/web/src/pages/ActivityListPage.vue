<script setup lang="ts">
import { onMounted } from 'vue';
import { TrackEventName, track } from '../analytics/track';
import { useActivityStore } from '../features/activity/activity.store';
import { formatDateRange } from '../shared/format';

const activity = useActivityStore();

onMounted(async () => {
  await track(TrackEventName.PAGE_VIEW, { page: 'activities' });
  await activity.load();
});
</script>

<template>
  <section class="activity-list-page">
    <h1>品牌活动</h1>

    <p v-if="activity.status === 'loading'">加载中…</p>
    <p v-else-if="activity.status === 'error'">活动加载失败，请稍后重试。</p>

    <template v-else>
      <section class="activity-group" data-group="ongoing">
        <h2 class="activity-group__title">进行中</h2>
        <p v-if="activity.current.length === 0" class="activity-group__empty">暂无进行中的活动。</p>
        <ul v-else class="activity-list">
          <li
            v-for="item in activity.current"
            :key="item.id"
            class="activity-card"
            :data-activity-id="item.id"
          >
            <RouterLink :to="`/activities/${item.id}`" class="activity-card__link">
              <h3>{{ item.name }}</h3>
              <p class="activity-card__range">{{ formatDateRange(item.startsAt, item.endsAt) }}</p>
              <p>{{ item.summary }}</p>
              <span class="activity-card__status" data-status="ongoing">进行中</span>
            </RouterLink>
          </li>
        </ul>
      </section>

      <section class="activity-group" data-group="ended">
        <h2 class="activity-group__title">已结束</h2>
        <p v-if="activity.ended.length === 0" class="activity-group__empty">暂无已结束的活动。</p>
        <ul v-else class="activity-list">
          <li
            v-for="item in activity.ended"
            :key="item.id"
            class="activity-card activity-card--ended"
            :data-activity-id="item.id"
          >
            <RouterLink :to="`/activities/${item.id}`" class="activity-card__link">
              <h3>{{ item.name }}</h3>
              <p class="activity-card__range">{{ formatDateRange(item.startsAt, item.endsAt) }}</p>
              <p>{{ item.summary }}</p>
              <span class="activity-card__status" data-status="ended">已结束</span>
            </RouterLink>
          </li>
        </ul>
      </section>
    </template>
  </section>
</template>

<style scoped>
.activity-list-page {
  display: grid;
  gap: var(--space-6);
}

.activity-group {
  display: grid;
  gap: var(--space-4);
}

.activity-group__title {
  margin: 0;
  font-size: 18px;
}

.activity-group__empty {
  margin: 0;
  font-size: 14px;
  color: var(--color-ink-muted);
}

.activity-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.activity-card {
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.activity-card--ended {
  opacity: 0.75;
}

.activity-card__link {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-4);
  color: inherit;
}

.activity-card__link:hover h3 {
  color: var(--color-brand);
}

.activity-card h3 {
  margin: 0;
  font-size: 16px;
}

.activity-card__range {
  margin: 0;
  font-size: 13px;
  color: var(--color-ink-muted);
}

.activity-card__status {
  justify-self: start;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  background: var(--color-line-soft, #eef2f6);
  color: var(--color-ink-muted);
}

.activity-card__status[data-status='ongoing'] {
  background: #e7f6ec;
  color: #1b7a3d;
}
</style>
