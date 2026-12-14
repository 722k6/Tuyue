<script setup lang="ts">
import type { ActivityDto } from '@tuyue/contracts';
import { AppTag, type TagTone, type TagVariant } from '@tuyue/ui';
import { computed, ref } from 'vue';
import { formatDateRange } from '../shared/format';

/**
 * 品牌活动卡片（US-UX-03）。
 *
 * 视觉接入 UX-01 设计系统：状态徽章用 AppTag，颜色/间距/圆角全部走 tokens 变量，
 * 与车型卡、经销商卡保持同一套语言。整卡由 RouterLink 包裹，点图片或标题都能进详情。
 * 封面走 `@error` 兜底，退化成品色块，避免浏览器碎图标。
 * .activity-card__range / __status 被 e2e 用例断言，勿改类名。
 */
type ActivityStatus = 'upcoming' | 'ongoing' | 'ended';

const props = withDefaults(
  defineProps<{ activity: ActivityDto; status?: ActivityStatus }>(),
  { status: 'ongoing' },
);

const STATUS_META: Record<
  ActivityStatus,
  { label: string; tone: TagTone; variant: TagVariant }
> = {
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
        <AppTag
          class="activity-card__status"
          :tone="meta.tone"
          :variant="meta.variant"
        >
          {{ meta.label }}
        </AppTag>
      </div>

      <div class="activity-card__body">
        <h3 class="activity-card__name">{{ activity.name }}</h3>
        <p class="activity-card__range">{{ formatDateRange(activity.startsAt, activity.endsAt) }}</p>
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
  border: 1px solid var(--color-line-soft);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  transition:
    transform var(--duration-base) var(--ease-standard),
    box-shadow var(--duration-base) var(--ease-standard),
    border-color var(--duration-base) var(--ease-standard);
}

.activity-card:hover {
  transform: translateY(-2px);
  border-color: var(--color-brand-line);
  box-shadow: var(--shadow-md);
}

.activity-card--ended {
  opacity: 0.82;
}

.activity-card__link {
  display: flex;
  flex: 1;
  flex-direction: column;
  color: inherit;
}

.activity-card__media {
  position: relative;
  aspect-ratio: 16 / 9;
  background: var(--color-surface-muted);
}

.activity-card__cover {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.activity-card__cover--fallback {
  display: grid;
  place-items: center;
  padding: var(--space-4);
  background:
    radial-gradient(circle at 22% 18%, rgb(89 211 196 / 45%), transparent 58%),
    linear-gradient(135deg, #1f3350 0%, var(--color-brand-600) 100%);
}

.activity-card__cover-text {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  letter-spacing: var(--tracking-wide);
  text-align: center;
  color: rgb(255 255 255 / 82%);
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
  padding: var(--space-4);
}

.activity-card__name {
  margin: 0;
  font-size: var(--text-md);
}

.activity-card:hover .activity-card__name {
  color: var(--color-brand);
}

.activity-card__range {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--color-ink-muted);
}

.activity-card__summary {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin: var(--space-1) 0 0;
  font-size: var(--text-sm);
  color: var(--color-ink-soft);
}

@media (prefers-reduced-motion: reduce) {
  .activity-card:hover {
    transform: none;
  }
}
</style>
