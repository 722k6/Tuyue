<script setup lang="ts">
import { AI_RECOMMEND_LIMITS } from '@tuyue/contracts';
import { computed } from 'vue';
import { TrackEventName, track } from '../analytics/track';
import EmptyState from '../components/EmptyState.vue';
import LoadingSkeleton from '../components/LoadingSkeleton.vue';
import AiRecommendCard from '../features/ai/AiRecommendCard.vue';
import { useAiRecommendStore } from '../features/ai/ai.store';

/**
 * AI 选车页（US-AI-02）。
 *
 * 页面上只有一件事需要保证：**访客看到的每一条理由都能在车型参数里找到出处**。
 * 所以这里不做「结果为空时补两台热门车」这类兜底——
 * 没匹配到就如实说没匹配到（PRD：AI 不虚构数据），
 * 缺参数的维度交给卡片占位，而不是让标签数量凭感觉变。
 *
 * 追问会话（US-AI-03）与卡片跳转 / 加入对比（US-AI-04）是林涛的活，
 * 本页留了 `ai-result__conversation` 之后的自然扩展位置，但没有提前实现。
 */
const ai = useAiRecommendStore();

const maxQuery = AI_RECOMMEND_LIMITS.query.max;
const queryLength = computed(() => ai.form.query.trim().length);

/**
 * 长句放脚本里而不是直接写成模板文本节点：
 * prettier 会在 100 列处折行，HTML 把源码换行渲染成一个空格，
 * 「3 款」就会变成「3  款」，中文段落被拆得七零八落。
 */
const lead =
  '说清用车场景和预算，AI 会从在售车型里挑出最多 3 款，并按动力、能耗、空间、价格四维说明推荐依据。';
const inputHint = '推荐理由只引用车型库已有参数；某项缺失时，对应维度显示「待补充」。';

async function submit(): Promise<void> {
  await ai.submit();
  if (ai.status !== 'ready') return;

  // 埋点只带结构化字段：需求原文可能含手机号、地址等个人信息，不上报。
  void track(TrackEventName.AI_MESSAGE, {
    provider: ai.provider ?? 'unknown',
    degraded: ai.degraded,
    resultCount: ai.items.length,
    hasBudget: Boolean(ai.form.budgetMinWan || ai.form.budgetMaxWan),
  });
}
</script>

<template>
  <section class="ai-page">
    <header class="ai-page__head">
      <h1>AI 选车</h1>
      <p class="ai-page__lead">{{ lead }}</p>
    </header>

    <form class="ai-form" @submit.prevent="submit">
      <label class="ai-form__label" for="ai-query">购车需求</label>
      <textarea
        id="ai-query"
        v-model="ai.form.query"
        class="ai-form__textarea"
        rows="3"
        :maxlength="maxQuery"
        placeholder="例如：家里两个孩子，周末常跑长途，预算 20-25 万，想要空间大一点的新能源 SUV"
      />
      <p class="ai-form__counter" aria-live="polite">{{ queryLength }} / {{ maxQuery }}</p>

      <div class="ai-form__budget">
        <span class="ai-form__label">预算（万元）</span>
        <input
          v-model="ai.form.budgetMinWan"
          class="ai-form__input"
          inputmode="decimal"
          aria-label="预算下限，单位万元"
          placeholder="下限，可不填"
        />
        <span class="ai-form__dash" aria-hidden="true">—</span>
        <input
          v-model="ai.form.budgetMaxWan"
          class="ai-form__input"
          inputmode="decimal"
          aria-label="预算上限，单位万元"
          placeholder="上限，可不填"
        />
      </div>

      <p v-if="ai.formError" class="ai-form__error" role="alert">{{ ai.formError }}</p>

      <div class="ai-form__actions">
        <button type="submit" class="ai-form__submit" :disabled="!ai.canSubmit">
          {{ ai.status === 'loading' ? '正在匹配…' : '开始推荐' }}
        </button>
        <p class="ai-form__hint">{{ inputHint }}</p>
      </div>
    </form>

    <LoadingSkeleton v-if="ai.status === 'loading'" :count="AI_RECOMMEND_LIMITS.topN" />

    <EmptyState
      v-else-if="ai.status === 'error'"
      tone="error"
      title="推荐没取到结果"
      :description="ai.errorMessage"
      action-label="重新尝试"
      @action="ai.retry()"
    />

    <section v-else-if="ai.hasResult" class="ai-result" aria-live="polite">
      <p class="ai-result__message">{{ ai.message }}</p>

      <!-- 降级必须说清楚：访客有权知道这句话不是模型说的 -->
      <p v-if="ai.degraded" class="ai-result__degraded">
        AI 主思路当前不可用，已退回规则筛选；推荐理由仍按车型参数生成，未做任何补写。
      </p>

      <ul v-if="ai.items.length" class="ai-result__grid">
        <li v-for="(item, index) in ai.items" :key="item.car.id">
          <AiRecommendCard :item="item" :rank="index + 1" />
        </li>
      </ul>

      <!-- 无匹配时只留标题：上面那句 message 已经说了「没找到」，description 再讲一遍是重复 -->
      <EmptyState v-else title="没有匹配的车型" />

      <p v-if="ai.isEmptyResult" class="ai-result__link">
        <RouterLink to="/cars">去车型库看看</RouterLink>
      </p>
    </section>
  </section>
</template>

<style scoped>
.ai-page {
  display: block;
}

.ai-page__head {
  margin-bottom: var(--space-5);
}

.ai-page__head h1 {
  margin: 0 0 var(--space-2);
  font-size: clamp(var(--text-2xl), 3.4vw, var(--text-3xl));
}

.ai-page__lead {
  margin: 0;
  max-width: 62ch;
  color: var(--color-ink-soft);
  font-size: var(--text-base);
}

.ai-form {
  padding: var(--space-6);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.ai-form__label {
  display: block;
  margin-bottom: var(--space-2);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  color: var(--color-ink-soft);
}

.ai-form__textarea {
  display: block;
  width: 100%;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-ink);
  font: inherit;
  font-size: var(--text-base);
  line-height: var(--leading-normal);
  resize: vertical;
  transition: border-color var(--duration-fast) var(--ease-standard);
}

.ai-form__textarea:hover {
  border-color: var(--color-ink-muted);
}

.ai-form__textarea:focus {
  border-color: var(--color-accent);
  outline: none;
}

.ai-form__counter {
  margin: var(--space-1) 0 var(--space-4);
  color: var(--color-ink-muted);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.ai-form__budget {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.ai-form__budget .ai-form__label {
  margin: 0 var(--space-1) 0 0;
}

.ai-form__input {
  width: 132px;
  min-height: 44px;
  padding: 0 var(--space-3);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-ink);
  font: inherit;
  font-size: var(--text-base);
  font-variant-numeric: tabular-nums;
  transition: border-color var(--duration-fast) var(--ease-standard);
}

.ai-form__input:hover {
  border-color: var(--color-ink-muted);
}

.ai-form__input:focus {
  border-color: var(--color-accent);
  outline: none;
}

.ai-form__dash {
  color: var(--color-ink-muted);
}

.ai-form__error {
  margin: var(--space-3) 0 0;
  color: var(--color-danger);
  font-size: var(--text-sm);
}

.ai-form__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-4);
  margin-top: var(--space-4);
}

.ai-form__submit {
  min-height: 48px;
  padding: 0 var(--space-6);
  border: 1px solid var(--color-brand);
  border-radius: var(--radius-sm);
  background: var(--color-brand);
  color: var(--color-ink-inverse);
  font-size: var(--text-base);
  font-weight: var(--weight-semibold);
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-standard),
    border-color var(--duration-fast) var(--ease-standard);
}

.ai-form__submit:hover:not(:disabled) {
  border-color: var(--color-accent-strong);
  background: var(--color-accent-strong);
}

.ai-form__submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.ai-form__hint {
  margin: 0;
  color: var(--color-ink-muted);
  font-size: var(--text-xs);
}

.ai-result {
  margin-top: var(--space-5);
}

.ai-result__message {
  margin: 0 0 var(--space-2);
  font-size: var(--text-base);
  color: var(--color-ink-soft);
}

.ai-result__degraded {
  margin: 0 0 var(--space-3);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-warning-line);
  border-radius: var(--radius-sm);
  background: var(--color-warning-soft);
  color: var(--color-warning);
  font-size: var(--text-sm);
}

.ai-result__grid {
  display: grid;
  /*
   * 卡片宽度封顶 340px：auto-fit + `1fr` 在只推荐 1 台车时会把卡片拉成整屏宽，
   * 配图跟着变成一张巨幅海报，比「卡片小一点、右边留白」难看得多。
   */
  grid-template-columns: repeat(auto-fit, minmax(268px, 340px));
  justify-content: start;
  gap: var(--space-4);
  margin: var(--space-3) 0 0;
  padding: 0;
  list-style: none;
}

/* 理由条数不同会让卡片高度参差，拉平到同一行最高的一张 */
.ai-result__grid li {
  display: flex;
}

.ai-result__grid li > * {
  width: 100%;
}

@media (max-width: 420px) {
  .ai-result__grid {
    grid-template-columns: 1fr;
  }
}

.ai-result__link {
  margin: var(--space-4) 0 0;
  font-size: var(--text-base);
}

@media (max-width: 640px) {
  .ai-form__input {
    width: 100%;
  }

  .ai-form__budget {
    flex-direction: column;
    align-items: stretch;
  }

  .ai-form__dash {
    display: none;
  }
}
</style>
