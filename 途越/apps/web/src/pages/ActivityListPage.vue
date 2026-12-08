<script setup lang="ts">
import { ActivityStatus } from '@tuyue/contracts';
import { onMounted } from 'vue';
import { TrackEventName, track } from '../analytics/track';
import EmptyState from '../components/EmptyState.vue';
import { useActivityStore } from '../features/activity/activity.store';

/**
 * 前台近期活动列表（US-ACT-01）。
 *
 * 验收要点落在这里：
 * - 分组正确：进行中的排前面、即将开始的单独成组，空组不出现；
 * - 已结束的活动由接口过滤掉（到期自动下架），列表里不会混进历史活动；
 * - 每张卡片都链到详情页，时间区间是访客判断要不要参与的第一信息。
 */
const activity = useActivityStore();

const STATUS_LABEL: Record<string, string> = {
  [ActivityStatus.ONGOING]: '进行中',
  [ActivityStatus.UPCOMING]: '即将开始',
  [ActivityStatus.ENDED]: '已结束',
};

onMounted(async () => {
  await track(TrackEventName.PAGE_VIEW, { page: 'activities' });
  await activity.load();
});

function formatRange(startsAt: string, endsAt: string): string {
  const format = (value: string) => value.slice(0, 10).replace(/-/g, '/');
  return `${format(startsAt)} - ${format(endsAt)}`;
}

function statusLabel(status: string): string {
  return STATUS_LABEL[status] ?? '';
}
</script>

<template>
  <section class="activities-page">
    <header class="activities-page__head">
      <p class="eyebrow">BRAND EVENTS</p>
      <h1>品牌活动</h1>
      <p class="activities-page__lead">近期开放的活动与试驾安排，按开始时间浏览，点进详情看具体安排。</p>
    </header>

    <p v-if="activity.status === 'loading'" class="activities-page__status" aria-live="polite">
      加载中…
    </p>

    <EmptyState
      v-else-if="activity.status === 'error'"
      tone="error"
      title="活动加载失败"
      description="活动信息暂时取不到，请稍后重试。"
      action-label="重新加载"
      @action="activity.load()"
    />

    <EmptyState
      v-else-if="activity.status === 'ready' && activity.groups.length === 0"
      title="近期暂无活动"
      description="下一场活动正在筹备中，可以先去车型页看看。"
    />

    <template v-else-if="activity.status === 'ready'">
      <section
        v-for="group in activity.groups"
        :key="group.status"
        class="activity-group"
        :data-group-status="group.status"
      >
        <h2 class="activity-group__title">
          {{ group.title }}
          <span class="activity-group__count">{{ group.items.length }}</span>
        </h2>

        <ul class="activity-list">
          <li
            v-for="item in group.items"
            :key="item.id"
            class="activity-card"
            :data-activity-id="item.id"
            :data-activity-status="group.status"
          >
            <div class="activity-card__head">
              <h3 class="activity-card__title">
                <RouterLink :to="`/activities/${item.id}`">{{ item.name }}</RouterLink>
              </h3>
              <span class="activity-card__status" :data-status="group.status">
                {{ statusLabel(group.status) }}
              </span>
            </div>
            <p class="activity-card__range">{{ formatRange(item.startsAt, item.endsAt) }}</p>
            <p class="activity-card__summary">{{ item.summary }}</p>
            <RouterLink class="activity-card__more" :to="`/activities/${item.id}`">
              查看详情
            </RouterLink>
          </li>
        </ul>
      </section>
    </template>
  </section>
</template>

<style scoped>
.activities-page__head {
  max-width: 62ch;
}

.activities-page__lead {
  margin: 0 0 var(--space-5);
  color: var(--color-ink-muted);
}

.activities-page__status {
  color: var(--color-ink-muted);
}

.activity-group + .activity-group {
  margin-top: var(--space-6);
}

.activity-group__title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0 0 var(--space-3);
  font-size: 1.1rem;
}

.activity-group__count {
  padding: 1px 9px;
  border-radius: var(--radius-pill);
  background: var(--color-brand-soft);
  color: var(--color-brand-strong);
  font-size: 0.78rem;
  font-weight: 600;
}

.activity-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.activity-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.activity-card__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
}

.activity-card__title {
  margin: 0;
  font-size: 1.02rem;
}

.activity-card__title a {
  color: var(--color-ink);
  text-decoration: none;
}

.activity-card__title a:hover {
  color: var(--color-brand);
}

.activity-card__status {
  flex-shrink: 0;
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  background: var(--color-surface-sunken);
  color: var(--color-ink-soft);
  font-size: 0.76rem;
  font-weight: 600;
}

.activity-card__status[data-status='ongoing'] {
  background: var(--color-brand-soft);
  color: var(--color-brand-strong);
}

.activity-card__range {
  margin: 0;
  color: var(--color-ink-muted);
  font-size: 0.86rem;
  font-variant-numeric: tabular-nums;
}

.activity-card__summary {
  margin: 0;
  color: var(--color-ink-soft);
  font-size: 0.92rem;
}

.activity-card__more {
  margin-top: auto;
  color: var(--color-brand);
  font-size: 0.9rem;
  font-weight: 600;
  text-decoration: none;
}

.activity-card__more:hover {
  text-decoration: underline;
}
</style>
