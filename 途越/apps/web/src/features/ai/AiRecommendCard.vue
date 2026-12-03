<script setup lang="ts">
import type { AiRecommendItem } from '@tuyue/contracts';
import { computed, ref } from 'vue';
import { formatPriceRange } from '../../shared/format';
import { energyLabel } from '../car/car-labels';
import AiReasonTags from './AiReasonTags.vue';

/**
 * AI 推荐卡片（US-AI-02）。
 *
 * 卡片只负责「摆事实」：车型信息 + 匹配度 + 四维推荐理由。
 * 理由全部由服务端按车型参数生成，这里连一个拼接用的字面量都不写，
 * 否则前台和接口哪天各说一套，评审时没人说得清哪个对。
 *
 * 跳转详情与「加入对比」属于 US-AI-04（林涛），不在本组件内，
 * 免得两条分支同时改这个文件。
 */
const props = defineProps<{ item: AiRecommendItem; rank: number }>();

const imageFailed = ref(false);

const score = computed(() => Math.max(0, Math.min(100, Math.round(props.item.score))));

/** 匹配度只分三档上色：90 以上强推、75 以上值得看、再低就是「备选」。 */
const scoreTone = computed(() => {
  if (score.value >= 90) return 'high';
  if (score.value >= 75) return 'mid';
  return 'low';
});
</script>

<template>
  <article class="ai-card" :data-car-id="item.car.id">
    <div class="ai-card__media">
      <img
        v-if="item.car.thumbnailUrl && !imageFailed"
        :src="item.car.thumbnailUrl"
        :alt="`${item.car.name} 车型外观`"
        loading="lazy"
        class="ai-card__image"
        @error="imageFailed = true"
      />
      <span v-else class="ai-card__image ai-card__image--fallback" aria-hidden="true">
        <span class="ai-card__image-text">{{ item.car.series }}</span>
      </span>
      <span class="ai-card__rank">推荐 {{ rank }}</span>
      <span class="ai-card__score" :data-tone="scoreTone" :title="`匹配度 ${score} 分（0-100）`">
        匹配度 {{ score }}
      </span>
    </div>

    <div class="ai-card__body">
      <p class="ai-card__meta">
        <span>{{ item.car.series }}</span>
        <span class="ai-card__dot" aria-hidden="true">·</span>
        <span>{{ energyLabel(item.car.energyType) }}</span>
      </p>
      <h3 class="ai-card__name">{{ item.car.name }}</h3>
      <p class="ai-card__price">
        {{ formatPriceRange(item.car.priceMinCents, item.car.priceMaxCents) }}
      </p>

      <p class="ai-card__reasons-title">推荐理由</p>
      <!-- 缺参数的维度由组件内部占位，外层不做长度判断：判断写在两处迟早会不一致 -->
      <AiReasonTags :reasons="item.reasons ?? []" />
    </div>
  </article>
</template>

<style scoped>
.ai-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--color-line-soft);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.ai-card__media {
  position: relative;
  display: block;
  aspect-ratio: 16 / 10;
  background: var(--color-surface-muted);
}

.ai-card__image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.ai-card__image--fallback {
  display: grid;
  place-items: center;
  background:
    radial-gradient(circle at 22% 18%, rgb(89 211 196 / 45%), transparent 58%),
    linear-gradient(135deg, #1f3350 0%, #2457a7 100%);
}

.ai-card__image-text {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.16em;
  color: rgb(255 255 255 / 78%);
}

.ai-card__rank {
  position: absolute;
  top: var(--space-3);
  left: var(--space-3);
  padding: 2px var(--space-2);
  border-radius: var(--radius-pill);
  background: rgb(255 255 255 / 92%);
  font-size: 12px;
  font-weight: 600;
  color: var(--color-brand-strong);
}

/* 匹配度是给访客看的相对排序依据，不做成进度条——数字本身比一条发光的条更少误导 */
.ai-card__score {
  position: absolute;
  right: var(--space-3);
  bottom: var(--space-3);
  padding: 2px var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--color-brand-strong);
  color: #fff;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.ai-card__score[data-tone='mid'] {
  background: rgb(36 87 167 / 88%);
}

.ai-card__score[data-tone='low'] {
  background: rgb(23 32 42 / 62%);
}

.ai-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-4);
}

.ai-card__meta {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  margin: 0;
  font-size: 12px;
  letter-spacing: 0.06em;
  color: var(--color-ink-muted);
}

.ai-card__dot {
  opacity: 0.6;
}

.ai-card__name {
  margin: 0;
  font-size: 18px;
}

.ai-card__price {
  margin: var(--space-1) 0 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--color-ink);
}

.ai-card__reasons-title {
  margin: var(--space-3) 0 var(--space-2);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-line-soft);
  font-size: 12px;
  font-weight: 600;
  color: var(--color-ink-muted);
}

@media (max-width: 640px) {
  .ai-card__media {
    aspect-ratio: 16 / 9;
  }
}
</style>
