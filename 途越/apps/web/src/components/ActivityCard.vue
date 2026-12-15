<script setup lang="ts">
import type { ActivityDto } from '@tuyue/contracts';
import { AppTag, type TagTone, type TagVariant } from '@tuyue/ui';
import { computed, ref } from 'vue';
import { formatDateRange } from '../shared/format';

/**
 * 品牌活动卡片（US-UX-03）——「旗舰展厅」视觉世界。
 * 白色圆角展板，封面 + 活动名 + 日期 + 一句说明；整卡由 RouterLink 包裹。
 * .activity-card__range / __status 被 e2e 用例断言，勿改类名。
 */
type ActivityStatus = 'upcoming' | 'ongoing' | 'ended';

const props = withDefaults(defineProps<{ activity: ActivityDto; status?: ActivityStatus }>(), {
  status: 'ongoing',
});

const STATUS_META: Record<ActivityStatus, { label: string; tone: TagTone; variant: TagVariant }> = {
  upcoming: { label: '即将开始', tone: 'brand', variant: 'soft' },
  ongoing: { label: '进行中', tone: 'success', variant: 'solid' },
  ended: { label: '已结束', tone: 'neutral', variant: 'soft' },
};

const meta = computed(() => STATUS_META[props.status]);
const imageFailed = ref(false);
</script>

<template>
  <article
    class="activity-card"
    :class="{ 'activity-card--ended': status === 'ended' }"
    :data-activity-id="activity.id"
  >
    <RouterLink :to="`/activities/${activity.id}`" class="activity-card__link">
      <div class="activity-card__media">
        <img
          v-if="activity.coverImageUrl && !imageFailed"
          :src="activity.coverImageUrl"
          :alt="`${activity.name} 活动封面`"
          loading="lazy"
          class="activity-card__cover"
          @error="imageFailed = true"
        />
        <span v-else class="activity-card__cover activity-card__cover--fallback" aria-hidden="true">
          <span class="activity-card__cover-text">{{ activity.name }}</span>
        </span>
        <AppTag class="activity-card__status" :tone="meta.tone" :variant="meta.variant">
          {{ meta.label }}
        </AppTag>
      </div>

      <div class="activity-card__body">
        <h3 class="activity-card__name">{{ activity.name }}</h3>
        <p class="activity-card__range">
          {{ formatDateRange(activity.startsAt, activity.endsAt) }}
        </p>
        <p class="activity-card__summary">{{ activity.summary }}</p>
      </div>
    </RouterLink>
  </article>
</template>

<style scoped>
.activity-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  transition:
    border-color var(--duration-base) var(--ease-standard),
    box-shadow var(--duration-base) var(--ease-standard),
    transform var(--duration-base) var(--ease-standard);
}

.activity-card:hover {
  border-color: var(--color-line);
  box-shadow: var(--shadow-md);
  transform: translateY(-4px);
}

.activity-card--ended {
  opacity: 0.78;
}

.activity-card__link {
  display: flex;
  flex: 1;
  flex-direction: column;
  color: inherit;
}

.activity-card__link:hover {
  color: inherit;
}

.activity-card__media {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: var(--color-hero-900);
}

.activity-card__cover {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--duration-slow) var(--ease-standard);
}

.activity-card:hover .activity-card__cover {
  transform: scale(1.04);
}

.activity-card__cover--fallback {
  display: grid;
  place-items: center;
  padding: var(--space-4);
  background: var(--color-hero-900);
}

.activity-card__cover-text {
  display: -webkit-box;
  overflow: hidden;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  color: var(--color-neutral-300);
  text-align: center;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.activity-card__status {
  position: absolute;
  top: var(--space-3);
  left: var(--space-3);
}

.activity-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-5);
}

.activity-card__name {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  color: var(--color-ink);
  transition: color var(--duration-fast) var(--ease-standard);
}

.activity-card:hover .activity-card__name {
  color: var(--color-accent-strong);
}

.activity-card__range {
  margin: 0;
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
  color: var(--color-ink-muted);
}

.activity-card__summary {
  display: -webkit-box;
  margin: var(--space-2) 0 0;
  overflow: hidden;
  font-size: var(--text-sm);
  color: var(--color-ink-soft);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

@media (max-width: 640px) {
  .activity-card__body {
    padding: var(--space-4);
  }
}

@media (prefers-reduced-motion: reduce) {
  .activity-card:hover,
  .activity-card:hover .activity-card__cover {
    transform: none;
  }
}
</style>
