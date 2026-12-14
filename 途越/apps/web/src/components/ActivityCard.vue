<script setup lang="ts">
import type { ActivityDto } from '@tuyue/contracts';
import { ref } from 'vue';
import { formatDateRange } from '../shared/format';

/**
 * 品牌活动卡片（US-UX-03）。
 *
 * 与车型卡片保持同一套视觉语言：封面、状态徽章、悬浮抬升。
 * 封面走 `@error` 兜底——活动没有上传封面或图片是死链时，退回品牌色块，
 * 避免浏览器碎图标。类名 .activity-card__range / __status 被 e2e 用例断言，勿改。
 */
defineProps<{ activity: ActivityDto; ended?: boolean }>();

const imageFailed = ref(false);
</script>

<template>
  <article
    class="activity-card"
    :class="{ 'activity-card--ended': ended }"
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
        <span class="activity-card__status" :data-status="ended ? 'ended' : 'ongoing'">
          {{ ended ? '已结束' : '进行中' }}
        </span>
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
    transform 0.18s ease,
    box-shadow 0.18s ease;
}

.activity-card:hover {
  transform: translateY(-2px);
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
    linear-gradient(135deg, #1f3350 0%, #2457a7 100%);
}

.activity-card__cover-text {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-align: center;
  color: rgb(255 255 255 / 82%);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.activity-card__status {
  position: absolute;
  top: var(--space-3);
  left: var(--space-3);
  padding: 2px var(--space-2);
  border-radius: var(--radius-pill);
  font-size: 12px;
  font-weight: 600;
  background: rgb(255 255 255 / 92%);
  color: var(--color-ink-muted);
}

.activity-card__status[data-status='ongoing'] {
  background: #e7f6ec;
  color: #1b7a3d;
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
  font-size: 17px;
}

.activity-card:hover .activity-card__name {
  color: var(--color-brand);
}

.activity-card__range {
  margin: 0;
  font-size: 13px;
  color: var(--color-ink-muted);
}

.activity-card__summary {
  margin: var(--space-1) 0 0;
  font-size: 13px;
  color: var(--color-ink-soft);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
