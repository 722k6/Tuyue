<script setup lang="ts">
import { AppButton, AppTag } from '@tuyue/ui';
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { TrackEventName, track } from '../analytics/track';
import EmptyState from '../components/EmptyState.vue';
import { useActivityDetailStore } from '../features/activity/activity-detail.store';
import { isEnded, isUpcoming } from '../features/activity/activity.store';
import { formatDateRange } from '../shared/format';

/**
 * 活动详情（US-ACT-01 + US-UX-03）。
 *
 * 加载用骨架、请求失败用 EmptyState；「活动不存在」保留独立 404 占位页
 * （大号 404 + h1 + 返回链接），e2e 依赖这套结构。
 * 状态徽章用 AppTag、报名按钮用 AppButton，接入 UX-01 设计系统。
 */
const route = useRoute();
const detail = useActivityDetailStore();
const signupHint = ref(false);
const coverFailed = ref(false);

const activityId = computed(() => String(route.params.id ?? ''));
const status = computed<'upcoming' | 'ongoing' | 'ended'>(() => {
  const activity = detail.activity;
  if (!activity) return 'ongoing';
  if (isEnded(activity)) return 'ended';
  if (isUpcoming(activity)) return 'upcoming';
  return 'ongoing';
});
const statusMeta = computed(() => {
  switch (status.value) {
    case 'ended':
      return { label: '已结束', tone: 'neutral' as const, variant: 'soft' as const };
    case 'upcoming':
      return { label: '即将开始', tone: 'brand' as const, variant: 'soft' as const };
    default:
      return { label: '进行中', tone: 'success' as const, variant: 'solid' as const };
  }
});
const isLoading = computed(() => detail.status === 'idle' || detail.status === 'loading');

async function load(): Promise<void> {
  await detail.load(activityId.value);
  if (detail.status === 'ready' && detail.activity) {
    void track(TrackEventName.PAGE_VIEW, { page: 'activity-detail', id: detail.activity.id });
  }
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
        <span class="activity-detail__skeleton-line activity-detail__skeleton-line--short" />
      </div>
    </div>

    <div v-else-if="detail.status === 'notFound'" class="activity-detail__placeholder">
      <p class="activity-detail__code">404</p>
      <h1>活动不存在</h1>
      <p class="activity-detail__placeholder-text">{{ detail.errorMessage }}</p>
      <RouterLink to="/activities" class="activity-detail__primary">看看其他活动</RouterLink>
    </div>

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
          <h1 class="activity-detail__name">{{ detail.activity.name }}</h1>
          <AppTag
            class="activity-detail__status"
            :tone="statusMeta.tone"
            :variant="statusMeta.variant"
          >
            {{ statusMeta.label }}
          </AppTag>
        </div>
        <p class="activity-detail__range">
          {{ formatDateRange(detail.activity.startsAt, detail.activity.endsAt) }}
        </p>
        <p class="activity-detail__summary">{{ detail.activity.summary }}</p>

        <AppButton
          v-if="status !== 'ended'"
          variant="primary"
          class="activity-detail__signup"
          :disabled="status === 'upcoming'"
          @click="signupHint = true"
        >
          立即报名
        </AppButton>
        <p v-if="status === 'upcoming'" class="activity-detail__hint">
          活动尚未开始，报名通道暂未开放。
        </p>
        <p v-else-if="signupHint && status === 'ongoing'" class="activity-detail__hint">
          报名通道即将开放，敬请期待。
        </p>
      </div>
    </article>
  </section>
</template>

<style scoped>
.activity-detail {
  display: grid;
  gap: var(--space-5);
}

.activity-detail__crumbs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-ink-muted);
}

.activity-detail__crumbs a {
  color: var(--color-ink-muted);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.activity-detail__crumbs a:hover {
  color: var(--color-accent-strong);
}

.activity-detail__skeleton {
  display: grid;
  gap: var(--space-5);
}

.activity-detail__skeleton-cover {
  height: clamp(200px, 32vw, 360px);
  border-radius: var(--radius-xl);
  background: var(--color-neutral-100);
}

.activity-detail__skeleton-body {
  display: grid;
  gap: var(--space-3);
}

.activity-detail__skeleton-line {
  height: 12px;
  border-radius: var(--radius-pill);
  background: var(--color-neutral-100);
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

.activity-detail__placeholder {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-8) var(--space-5);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
  text-align: center;
}

.activity-detail__placeholder h1 {
  margin: 0;
  font-size: var(--text-2xl);
}

.activity-detail__code {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-4xl);
  font-weight: var(--weight-extrabold);
  line-height: 1;
  color: var(--color-neutral-500);
}

.activity-detail__placeholder-text {
  margin: 0 0 var(--space-4);
  font-size: var(--text-sm);
  color: var(--color-ink-muted);
}

.activity-detail__primary {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-brand);
  color: var(--color-ink-inverse);
  font-size: var(--text-base);
  font-weight: var(--weight-semibold);
}

.activity-detail__primary:hover {
  background: var(--color-accent-strong);
  color: var(--color-ink-inverse);
}

.activity-detail__article {
  display: grid;
  gap: var(--space-5);
}

.activity-detail__cover {
  width: 100%;
  max-height: 420px;
  object-fit: cover;
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-md);
}

.activity-detail__body {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-6);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.activity-detail__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.activity-detail__name {
  margin: 0;
  font-size: clamp(var(--text-2xl), 3vw, var(--text-3xl));
}

.activity-detail__range {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  font-variant-numeric: tabular-nums;
  color: var(--color-ink-muted);
}

.activity-detail__summary {
  margin: 0;
  font-size: var(--text-base);
  line-height: var(--leading-relaxed);
  color: var(--color-ink-soft);
}

.activity-detail__signup {
  justify-self: start;
  margin-top: var(--space-2);
}

.activity-detail__hint {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--color-ink-muted);
}
</style>
