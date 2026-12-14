<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { TrackEventName, track } from '../analytics/track';
import EmptyState from '../components/EmptyState.vue';
import { useActivityDetailStore } from '../features/activity/activity-detail.store';
import { formatDateRange } from '../shared/format';

/**
 * 活动详情（US-ACT-01 + US-UX-03）。
 *
 * 状态与其他前台页对齐：加载用骨架、404 与失败都用 EmptyState，
 * 封面加载失败则不渲染，避免露出碎图标。
 */
const route = useRoute();
const router = useRouter();
const detail = useActivityDetailStore();
const signupHint = ref(false);
const coverFailed = ref(false);

const activityId = computed(() => String(route.params.id ?? ''));
const isEnded = computed(() => {
  const activity = detail.activity;
  return activity ? new Date(activity.endsAt) < new Date() : false;
});
const isLoading = computed(() => detail.status === 'idle' || detail.status === 'loading');

async function load(): Promise<void> {
  await detail.load(activityId.value);
  if (detail.status === 'ready' && detail.activity) {
    void track(TrackEventName.PAGE_VIEW, { page: 'activity-detail', id: detail.activity.id });
  }
}

function goToList(): void {
  void router.push('/activities');
}

onMounted(load);
watch(activityId, () => {
  coverFailed.value = false;
  void load();
});
</script>

<template>
  <section class="activity-detail">
    <nav class="activity-detail__crumbs" aria-label="面包屑">
      <RouterLink to="/">首页</RouterLink>
      <span aria-hidden="true">/</span>
      <RouterLink to="/activities">品牌活动</RouterLink>
    </nav>

    <div v-if="isLoading" class="activity-detail__skeleton" aria-busy="true" aria-live="polite">
      <span class="sr-only">正在加载活动</span>
      <div class="activity-detail__skeleton-cover" aria-hidden="true" />
      <div class="activity-detail__skeleton-body" aria-hidden="true">
        <span class="activity-detail__skeleton-line activity-detail__skeleton-line--title" />
        <span class="activity-detail__skeleton-line" />
        <span class="activity-detail__skeleton-line" />
        <span class="activity-detail__skeleton-line activity-detail__skeleton-line--short" />
      </div>
    </div>

    <EmptyState
      v-else-if="detail.status === 'notFound'"
      title="活动不存在或已下线"
      :description="detail.errorMessage"
      action-label="看看其他活动"
      @action="goToList"
    />

    <EmptyState
      v-else-if="detail.status === 'error'"
      tone="error"
      title="活动详情加载失败"
      :description="detail.errorMessage"
      action-label="重新加载"
      @action="load"
    />

    <article v-else-if="detail.activity" class="activity-detail__article">
      <img
        v-if="detail.activity.coverImageUrl && !coverFailed"
        class="activity-detail__cover"
        :src="detail.activity.coverImageUrl"
        :alt="`${detail.activity.name} 活动封面`"
        @error="coverFailed = true"
      />
      <div class="activity-detail__body">
        <div class="activity-detail__head">
          <h1>{{ detail.activity.name }}</h1>
          <span
            class="activity-detail__status"
            :data-status="isEnded ? 'ended' : 'ongoing'"
          >
            {{ isEnded ? '已结束' : '进行中' }}
          </span>
        </div>
        <p class="activity-detail__range">{{ formatDateRange(detail.activity.startsAt, detail.activity.endsAt) }}</p>
        <p class="activity-detail__summary">{{ detail.activity.summary }}</p>

        <button
          v-if="!isEnded"
          type="button"
          class="activity-detail__primary"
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

.activity-detail__crumbs a:hover {
  color: var(--color-brand);
}

.activity-detail__skeleton {
  display: grid;
  gap: var(--space-5);
}

.activity-detail__skeleton-cover {
  height: clamp(200px, 32vw, 320px);
  border-radius: var(--radius-lg);
  background: var(--color-surface-muted);
}

.activity-detail__skeleton-body {
  display: grid;
  gap: var(--space-3);
}

.activity-detail__skeleton-line {
  height: 14px;
  border-radius: var(--radius-pill);
  background: var(--color-surface-muted);
}

.activity-detail__skeleton-line--title {
  width: 45%;
  height: 24px;
}

.activity-detail__skeleton-line--short {
  width: 30%;
}

.activity-detail__skeleton-cover,
.activity-detail__skeleton-line {
  animation: activity-pulse 1.4s ease-in-out infinite;
}

@keyframes activity-pulse {
  0%,
  100% {
    opacity: 0.55;
  }

  50% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .activity-detail__skeleton-cover,
  .activity-detail__skeleton-line {
    animation: none;
  }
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
  padding: var(--space-5);
  border: 1px solid var(--color-line-soft);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.activity-detail__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.activity-detail__head h1 {
  margin: 0;
  font-size: clamp(1.4rem, 3vw, 1.75rem);
}

.activity-detail__range {
  margin: 0;
  font-size: 14px;
  color: var(--color-ink-muted);
}

.activity-detail__status {
  padding: 2px 10px;
  border-radius: var(--radius-pill);
  font-size: 12px;
  font-weight: 600;
  background: var(--color-surface-muted);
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
  margin-top: var(--space-2);
  padding: var(--space-2) var(--space-5);
  border: none;
  border-radius: var(--radius-sm);
  background: var(--color-brand);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}

.activity-detail__primary:hover {
  background: var(--color-brand-strong);
}

.activity-detail__hint {
  margin: 0;
  font-size: 13px;
  color: var(--color-ink-muted);
}
</style>
