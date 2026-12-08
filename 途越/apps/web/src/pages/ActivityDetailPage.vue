<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { TrackEventName, track } from '../analytics/track';
import { useActivityDetailStore } from '../features/activity/activity-detail.store';
import { formatDateRange } from '../shared/format';

const route = useRoute();
const detail = useActivityDetailStore();
const signupHint = ref(false);

const activityId = computed(() => String(route.params.id ?? ''));
const isEnded = computed(() => {
  const activity = detail.activity;
  return activity ? new Date(activity.endsAt) < new Date() : false;
});

async function load(): Promise<void> {
  await detail.load(activityId.value);
  if (detail.status === 'ready' && detail.activity) {
    void track(TrackEventName.PAGE_VIEW, { page: 'activity-detail', id: detail.activity.id });
  }
}

onMounted(load);
watch(activityId, () => void load());
</script>

<template>
  <section class="activity-detail">
    <nav class="activity-detail__crumbs" aria-label="面包屑">
      <RouterLink to="/">首页</RouterLink>
      <span aria-hidden="true">/</span>
      <RouterLink to="/activities">品牌活动</RouterLink>
    </nav>

    <p v-if="detail.status === 'loading' || detail.status === 'idle'">加载中…</p>

    <div v-else-if="detail.status === 'notFound'" class="activity-detail__placeholder">
      <p class="activity-detail__code">404</p>
      <h1>活动不存在</h1>
      <p>{{ detail.errorMessage }}</p>
      <RouterLink to="/activities" class="activity-detail__primary">看看其他活动</RouterLink>
    </div>

    <div v-else-if="detail.status === 'error'" class="activity-detail__placeholder">
      <h1>活动详情加载失败</h1>
      <p>{{ detail.errorMessage }}</p>
      <button type="button" class="activity-detail__primary" @click="load">重新加载</button>
    </div>

    <article v-else-if="detail.activity" class="activity-detail__article">
      <img
        v-if="detail.activity.coverImageUrl"
        class="activity-detail__cover"
        :src="detail.activity.coverImageUrl"
        :alt="`${detail.activity.name} 活动封面`"
      />
      <div class="activity-detail__body">
        <h1>{{ detail.activity.name }}</h1>
        <p class="activity-detail__range">{{ formatDateRange(detail.activity.startsAt, detail.activity.endsAt) }}</p>
        <span class="activity-detail__status" :data-status="isEnded ? 'ended' : 'ongoing'">
          {{ isEnded ? '已结束' : '进行中' }}
        </span>
        <p class="activity-detail__summary">{{ detail.activity.summary }}</p>

        <button
          v-if="!isEnded"
          type="button"
          class="activity-detail__primary activity-detail__signup"
          @click="signupHint = true"
        >
          立即报名
        </button>
        <p v-if="signupHint && !isEnded" class="activity-detail__hint">报名通道即将开放，敬请期待。</p>
      </div>
    </article>
  </section>
</template>

<style scoped>
.activity-detail {
  display: grid;
  gap: var(--space-4);
}

.activity-detail__crumbs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  font-size: 13px;
  color: var(--color-ink-muted);
}

.activity-detail__crumbs a {
  color: var(--color-ink-muted);
}

.activity-detail__article {
  display: grid;
  gap: var(--space-5);
}

.activity-detail__cover {
  width: 100%;
  max-height: 360px;
  object-fit: cover;
  border-radius: var(--radius-lg);
}

.activity-detail__body {
  display: grid;
  gap: var(--space-3);
}

.activity-detail__body h1 {
  margin: 0;
  font-size: 26px;
}

.activity-detail__range {
  margin: 0;
  font-size: 14px;
  color: var(--color-ink-muted);
}

.activity-detail__status {
  justify-self: start;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 12px;
  background: var(--color-line-soft, #eef2f6);
  color: var(--color-ink-muted);
}

.activity-detail__status[data-status='ongoing'] {
  background: #e7f6ec;
  color: #1b7a3d;
}

.activity-detail__summary {
  margin: 0;
  font-size: 15px;
  line-height: 1.8;
  color: var(--color-ink-soft);
}

.activity-detail__primary {
  justify-self: start;
  padding: var(--space-2) var(--space-5);
  border: none;
  border-radius: var(--radius-sm);
  background: var(--color-brand);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}

.activity-detail__hint {
  margin: 0;
  font-size: 13px;
  color: var(--color-ink-muted);
}

.activity-detail__placeholder {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-8) var(--space-5);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  text-align: center;
}

.activity-detail__code {
  margin: 0;
  font-size: 56px;
  font-weight: 800;
  line-height: 1;
  color: var(--color-line);
}
</style>
