<script setup lang="ts">
import type { AiRecommendItem } from '@tuyue/contracts';
import { nextTick, ref } from 'vue';
import { useRouter } from 'vue-router';
import AiRecommendCard from '../features/ai/AiRecommendCard.vue';
import { useAiConversationStore } from '../features/ai/ai.conversation.store';
import { useCompareStore } from '../features/compare/compare.store';
import AiRecommendPage from './AiRecommendPage.vue';

const ai = useAiConversationStore();
const compare = useCompareStore();
const router = useRouter();
const input = ref('');
const feed = ref<HTMLElement | null>(null);

async function send(): Promise<void> {
  const content = input.value;
  if (!content.trim()) return;
  input.value = '';
  await ai.send(content);
  await nextTick();
  feed.value?.scrollTo({ top: feed.value.scrollHeight, behavior: 'smooth' });
}

function openDetail(item: AiRecommendItem): void {
  void router.push(`/cars/${encodeURIComponent(item.car.id)}`);
}

async function addCompare(item: AiRecommendItem): Promise<void> {
  await compare.add(item.car);
}
</script>

<template>
  <section class="ai-page">
    <!--
      US-AI-02 的预算表单与四维理由展示保留在页面首段；连续追问在下方接续，
      避免后合并的 US-AI-03/04 把已经交付的推荐理由界面整体替换掉。
    -->
    <AiRecommendPage class="ai-recommend" />

    <header class="ai-page__header">
      <div>
        <h1>继续追问，找到更合适的车型</h1>
        <p>对话会保存在当前浏览器；推荐只使用途越真实车型库。</p>
      </div>
      <button v-if="ai.messages.length" type="button" class="clear-button" @click="ai.clear">
        清空会话
      </button>
    </header>

    <div ref="feed" class="chat-feed" aria-live="polite">
      <div v-if="ai.messages.length === 0" class="chat-empty">
        <strong>可以这样问</strong>
        <p>“预算 25 万，家用 SUV，注重空间和续航”</p>
      </div>

      <article
        v-for="message in ai.messages"
        :key="message.id"
        class="message"
        :class="`message--${message.role}`"
      >
        <p class="message__content">{{ message.content }}</p>
        <small v-if="message.degraded" class="message__hint">AI 暂不可用，已使用车型规则筛选</small>

        <div v-if="message.recommendations?.length" class="recommendations">
          <div v-for="(item, index) in message.recommendations" :key="item.car.id">
            <AiRecommendCard :item="item" :rank="index + 1" />
            <div class="recommendation-card__actions">
              <button type="button" @click="openDetail(item)">查看详情</button>
              <button type="button" @click="addCompare(item)">
                {{ compare.has(item.car.id) ? '已加入对比' : '加入对比' }}
              </button>
            </div>
          </div>
        </div>
      </article>

      <p v-if="ai.loading" class="typing">正在结合最近 5 轮对话分析…</p>
      <p v-if="ai.error" class="chat-error" role="alert">{{ ai.error }}</p>
    </div>

    <form class="composer" @submit.prevent="send">
      <label for="ai-message">描述需求或继续追问</label>
      <div class="composer__row">
        <textarea
          id="ai-message"
          v-model="input"
          maxlength="200"
          rows="2"
          placeholder="例如：这几款车的续航怎么样？"
          @keydown.ctrl.enter="send"
        />
        <button type="submit" :disabled="ai.loading || !input.trim()">发送</button>
      </div>
      <small>{{ input.length }}/200 · Ctrl + Enter 发送</small>
    </form>
  </section>
</template>

<style scoped>
.ai-page {
  display: grid;
  gap: var(--space-6);
}

.ai-page__header {
  display: flex;
  justify-content: space-between;
  gap: var(--space-5);
  align-items: flex-start;
}

.ai-page__header h1 {
  margin: 0 0 var(--space-2);
  font-size: clamp(var(--text-2xl), 3.4vw, var(--text-3xl));
}

.ai-page__header p {
  margin: 0;
  max-width: 62ch;
  color: var(--color-ink-soft);
}

.clear-button {
  flex: none;
  height: 38px;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-standard),
    background-color var(--duration-fast) var(--ease-standard);
}

.clear-button:hover {
  border-color: var(--color-ink);
}

.chat-feed {
  min-height: 360px;
  max-height: 62vh;
  overflow: auto;
  padding: var(--space-6);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.chat-empty {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-8) var(--space-5);
  color: var(--color-ink-muted);
  text-align: center;
}

.chat-empty strong {
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: var(--weight-bold);
  color: var(--color-ink);
}

.chat-empty p {
  margin: 0;
}

.message {
  width: min(86%, 820px);
  margin: 0 0 var(--space-5);
}

.message--user {
  margin-left: auto;
}

.message__content {
  margin: 0;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-line-soft);
  border-radius: var(--radius-lg);
  background: var(--color-surface-muted);
  line-height: var(--leading-normal);
  white-space: pre-wrap;
}

.message--user .message__content {
  border-color: var(--color-carbon-blue);
  background: var(--color-carbon-blue);
  color: var(--color-ink-inverse);
}

.message__hint {
  display: block;
  margin: var(--space-1) 0 0;
  font-size: var(--text-xs);
  color: var(--color-warning);
}

.recommendations {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--space-4);
  margin-top: var(--space-4);
}

.recommendation-card__actions {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-2);
}

.recommendation-card__actions button {
  flex: 1;
  min-height: 38px;
  padding: 0 var(--space-3);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-standard),
    background-color var(--duration-fast) var(--ease-standard);
}

.recommendation-card__actions button:hover {
  border-color: var(--color-ink);
}

.recommendation-card__actions button:last-child {
  border-color: var(--color-brand);
  background: var(--color-brand);
  color: var(--color-ink-inverse);
}

.recommendation-card__actions button:last-child:hover {
  border-color: var(--color-accent-strong);
  background: var(--color-accent-strong);
}

.typing,
.chat-error {
  margin: var(--space-2) 0;
  font-size: var(--text-sm);
  color: var(--color-ink-muted);
}

.chat-error {
  color: var(--color-danger);
}

.composer {
  position: relative;
  margin-top: var(--space-1);
  padding: var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.composer label {
  display: block;
  margin-bottom: var(--space-2);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-ink-soft);
}

.composer__row {
  display: flex;
  gap: var(--space-2);
}

.composer textarea {
  flex: 1;
  min-height: 52px;
  resize: vertical;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  font: inherit;
  font-size: var(--text-base);
  transition:
    border-color var(--duration-fast) var(--ease-standard),
    box-shadow var(--duration-fast) var(--ease-standard);
}

.composer textarea:focus {
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px var(--color-accent-100);
  outline: none;
}

.composer button {
  width: 96px;
  border: 1px solid var(--color-brand);
  border-radius: var(--radius-sm);
  background: var(--color-brand);
  color: var(--color-ink-inverse);
  font-weight: var(--weight-semibold);
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-standard),
    border-color var(--duration-fast) var(--ease-standard);
}

.composer button:hover:not(:disabled) {
  border-color: var(--color-accent-strong);
  background: var(--color-accent-strong);
}

.composer button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.composer small {
  display: block;
  margin-top: var(--space-2);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
  color: var(--color-ink-muted);
}

@media (max-width: 640px) {
  .ai-page__header {
    display: block;
  }

  .clear-button {
    margin-top: var(--space-3);
  }

  .chat-feed {
    padding: var(--space-3);
    max-height: 58vh;
  }

  .message {
    width: 96%;
  }

  .recommendations {
    grid-template-columns: 1fr;
  }

  .composer__row {
    align-items: stretch;
  }

  .composer button {
    width: 72px;
  }
}
</style>
