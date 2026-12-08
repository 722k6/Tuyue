<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { TrackEventName, track } from '../analytics/track';
import EmptyState from '../components/EmptyState.vue';
import { useActivityDetailStore } from '../features/activity/activity-detail.store';

/**
 * 活动详情（US-ACT-01）。
 *
 * 验收要点：
 * - 时间与详情来自 CMS，不在前端拼文案；
 * - 活动结束时隐藏报名入口，改成一句「已结束」说明——访客从分享链接进来看到
 *   「已结束」比看到一个点了没反应的报名按钮更清楚；
 * - id 不存在 / 未发布的草稿统一落 404 占位页，不白屏也不泄露草稿。
 */
const route = useRoute();
const router = useRouter();
const detail = useActivityDetailStore();

const activityId = computed(() => String(route.params.id ?? ''));

const phaseLabel = computed(() => {
  if (detail.phase === 'ongoing') return '进行中';
  if (detail.phase === 'ended') return '已结束';
  return '即将开始';
});

function formatRange(startsAt: string, endsAt: string): string {
  const format = (value: string) => value.slice(0, 10).replace(/-/g, '/');
  return `${format(startsAt)} - ${format(endsAt)}`;
}

async function load(): Promise<void> {
  await detail.load(activityId.value);
  if (detail.status === 'ready' && detail.activity) {
    void track(TrackEventName.ACTIVITY_IMPRESSION, {
      activityId: detail.activity.id,
      phase: detail.phase,
    });
  }
}

onMounted(load);
// 从详情页跳到另一场活动时组件会被复用，必须跟着 id 重新取数
watch(activityId, () => void load());
</script>

<template>
  <section class="activity-detail">
    <nav class="activity-detail__crumbs" aria-label="面包屑">
      <RouterLink to="/">首页</RouterLink>
      <span class="activity-detail__crumb-sep" aria-hidden="true">/</span>
      <RouterLink to="/activities">活动</RouterLink>
      <template v-if="detail.activity">
        <span class="activity-detail__crumb-sep" aria-hidden="true">/</span>
        <span aria-current="page">{{ detail.activity.name }}</span>
      </template>
    </nav>

    <p v-if="detail.status === 'loading' || detail.status === 'idle'" aria-live="polite">加载中…</p>

    <EmptyState
      v-else-if="detail.status === 'notFound'"
      title="活动不存在"
      description="这场活动可能已经撤下，或者链接写错了。"
      action-label="查看近期活动"
      @action="router.push('/activities')"
    />

    <EmptyState
      v-else-if="detail.status === 'error'"
      tone="error"
      title="活动详情加载失败"
      :description="detail.errorMessage"
      action-label="重新加载"
      @action="load()"
    />

    <article v-else-if="detail.activity" class="activity-detail__body">
      <header class="activity-detail__head">
        <span class="activity-detail__badge" :data-phase="detail.phase">{{ phaseLabel }}</span>
        <h1>{{ detail.activity.name }}</h1>
        <p class="activity-detail__range" data-testid="activity-range">
          {{ formatRange(detail.activity.startsAt, detail.activity.endsAt) }}
        </p>
      </header>

      <p class="activity-detail__summary">{{ detail.activity.summary }}</p>

      <footer class="activity-detail__actions">
        <RouterLink
          v-if="!detail.ended"
          class="activity-detail__cta"
          to="/dealers"
          data-testid="activity-signup"
        >
          我要报名
        </RouterLink>
        <p v-else class="activity-detail__ended" data-testid="activity-ended">
          本活动已结束，报名入口已关闭。
        </p>
        <RouterLink class="activity-detail__back" to="/activities">返回活动列表</RouterLink>
      </footer>
    </article>
  </section>
</template>

<style scoped>
.activity-detail__crumbs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
  color: var(--color-ink-muted);
  font-size: 0.86rem;
}

.activity-detail__crumbs a {
  color: var(--color-ink-muted);
  text-decoration: none;
}

.activity-detail__crumbs a:hover {
  color: var(--color-brand);
}

.activity-detail__crumb-sep {
  color: var(--color-line);
}

.activity-detail__head {
  display: grid;
  gap: var(--space-2);
}

.activity-detail__badge {
  justify-self: start;
  padding: 2px 10px;
  border-radius: var(--radius-pill);
  background: var(--color-brand-soft);
  color: var(--color-brand-strong);
  font-size: 0.78rem;
  font-weight: 600;
}

.activity-detail__badge[data-phase='ended'] {
  background: var(--color-surface-sunken);
  color: var(--color-ink-muted);
}

.activity-detail__range {
  margin: 0;
  color: var(--color-ink-muted);
  font-variant-numeric: tabular-nums;
}

.activity-detail__summary {
  max-width: 70ch;
  margin: var(--space-4) 0 var(--space-5);
  color: var(--color-ink-soft);
  line-height: 1.75;
}

.activity-detail__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-line);
}

.activity-detail__cta {
  padding: 10px 22px;
  border-radius: var(--radius-pill);
  background: var(--color-brand);
  color: #fff;
  font-weight: 600;
  text-decoration: none;
}

.activity-detail__cta:hover {
  background: var(--color-brand-strong);
}

.activity-detail__ended {
  margin: 0;
  padding: 8px 14px;
  border-radius: var(--radius-sm);
  background: var(--color-surface-sunken);
  color: var(--color-ink-muted);
  font-size: 0.9rem;
}

.activity-detail__back {
  color: var(--color-brand);
  text-decoration: none;
}

.activity-detail__back:hover {
  text-decoration: underline;
}
</style>
