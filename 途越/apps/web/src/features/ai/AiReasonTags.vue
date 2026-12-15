<script setup lang="ts">
/**
 * 推荐理由标签（US-AI-02）。
 *
 * 四个维度固定位置渲染：服务端缺哪一维，那一格就显示「待补充」，
 * 而不是把标签挤在一起——否则用户会以为这车只有三个卖点。
 * 文案全部来自接口的 `label` / `detail`，组件本身不拼任何参数，
 * 保证同一台车在卡片、详情页、对比页说的是同一句话。
 */
import {
  AI_RECOMMEND_REASON_LABEL,
  AI_RECOMMEND_REASON_ORDER,
  type AiReasonDimension,
  type AiRecommendReason,
} from '@tuyue/contracts';
import { computed } from 'vue';

const props = withDefaults(defineProps<{ reasons?: AiRecommendReason[] }>(), {
  reasons: () => [],
});

type Tone = 'strong' | 'normal' | 'weak' | 'missing';

interface ReasonSlot {
  dimension: AiReasonDimension;
  label: string;
  detail: string;
  tone: Tone;
}

/** 分数只影响标签强弱：85 以上是主推点，72 以上正常，再低就是「能接受但不出彩」。 */
function toneOf(score: number): Tone {
  if (score >= 85) return 'strong';
  if (score >= 72) return 'normal';
  return 'weak';
}

const slots = computed<ReasonSlot[]>(() =>
  AI_RECOMMEND_REASON_ORDER.map((dimension) => {
    const hit = props.reasons.find((reason) => reason.dimension === dimension);
    const fallbackLabel = AI_RECOMMEND_REASON_LABEL[dimension];
    if (!hit) {
      return { dimension, label: fallbackLabel, detail: '', tone: 'missing' as Tone };
    }
    return {
      dimension,
      label: hit.label || fallbackLabel,
      detail: hit.detail,
      tone: toneOf(hit.score),
    };
  }),
);
</script>

<template>
  <ul class="reason-tags" aria-label="推荐理由">
    <li
      v-for="slot in slots"
      :key="slot.dimension"
      class="reason-tag"
      :data-dimension="slot.dimension"
      :data-tone="slot.tone"
    >
      <span class="reason-tag__label">{{ slot.label }}</span>
      <span v-if="slot.tone === 'missing'" class="reason-tag__detail reason-tag__detail--empty">
        待补充
      </span>
      <span v-else class="reason-tag__detail">{{ slot.detail }}</span>
    </li>
  </ul>
</template>

<style scoped>
.reason-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.reason-tag {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-1);
  max-width: 100%;
  padding: 3px var(--space-2);
  border: 1px solid var(--color-line-soft);
  border-radius: var(--radius-xs);
  background: var(--color-surface-muted);
  font-size: var(--text-xs);
  line-height: var(--leading-snug);
}

.reason-tag[data-tone='strong'] {
  border-color: var(--color-accent-200);
  background: var(--color-accent-100);
  color: var(--color-accent-strong);
}

.reason-tag[data-tone='weak'] {
  color: var(--color-ink-muted);
}

.reason-tag[data-tone='missing'] {
  border-style: dashed;
  color: var(--color-ink-muted);
}

.reason-tag__label {
  font-weight: var(--weight-semibold);
  white-space: nowrap;
}

/* 长文本必须能换行：轴距 + 座位 + 长车型名的组合会撑破窄卡片。 */
.reason-tag__detail {
  min-width: 0;
  white-space: normal;
  word-break: break-word;
}

.reason-tag__detail--empty {
  font-style: normal;
  color: var(--color-ink-muted);
}
</style>
