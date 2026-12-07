<script setup lang="ts">
import type { AiRecommendItem } from '@tuyue/contracts';
import { nextTick, ref } from 'vue';
import { useRouter } from 'vue-router';
import { resolveAssetUrl } from '../api';
import { useAiStore } from '../features/ai/ai.store';
import { useCompareStore } from '../features/compare/compare.store';
import { formatPriceRange } from '../shared/format';

const ai = useAiStore();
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
    <header class="ai-page__header">
      <div>
        <p class="eyebrow">AI 选车助手</p>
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
          <article
            v-for="item in message.recommendations"
            :key="item.car.id"
            class="recommendation-card"
            tabindex="0"
            role="link"
            @click="openDetail(item)"
            @keydown.enter="openDetail(item)"
          >
            <img :src="resolveAssetUrl(item.car.thumbnailUrl)" :alt="item.car.name" />
            <div class="recommendation-card__body">
              <span class="recommendation-card__score">匹配度 {{ item.score }}</span>
              <h2>{{ item.car.name }}</h2>
              <p>{{ item.car.tagline }}</p>
              <strong>{{
                formatPriceRange(item.car.priceMinCents, item.car.priceMaxCents)
              }}</strong>
              <div class="recommendation-card__actions">
                <button type="button" @click.stop="openDetail(item)">查看详情</button>
                <button type="button" @click.stop="addCompare(item)">
                  {{ compare.has(item.car.id) ? '已加入对比' : '加入对比' }}
                </button>
              </div>
            </div>
          </article>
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
  width: min(1120px, calc(100% - 32px));
  margin: 0 auto;
  padding: 40px 0 120px;
}
.ai-page__header {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  align-items: flex-start;
  margin-bottom: 24px;
}
.ai-page__header h1 {
  margin: 6px 0 8px;
}
.ai-page__header p {
  margin: 0;
  color: #627181;
}
.clear-button {
  border: 1px solid #ccd5de;
  border-radius: 10px;
  background: #fff;
  padding: 9px 14px;
  cursor: pointer;
}
.chat-feed {
  min-height: 420px;
  max-height: 62vh;
  overflow: auto;
  padding: 24px;
  border: 1px solid #dbe2e8;
  border-radius: 18px;
  background: #f7f9fb;
}
.chat-empty {
  color: #627181;
  text-align: center;
  padding: 100px 20px;
}
.message {
  width: min(88%, 880px);
  margin: 0 0 18px;
}
.message--user {
  margin-left: auto;
}
.message__content {
  margin: 0;
  padding: 13px 16px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 4px 16px rgb(20 39 58 / 6%);
  white-space: pre-wrap;
}
.message--user .message__content {
  background: #16324a;
  color: #fff;
}
.message__hint {
  display: block;
  margin: 6px 4px;
  color: #8a6514;
}
.recommendations {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
  margin-top: 12px;
}
.recommendation-card {
  overflow: hidden;
  border: 1px solid #dbe2e8;
  border-radius: 14px;
  background: #fff;
  cursor: pointer;
}
.recommendation-card:focus-visible {
  outline: 3px solid #59d3c4;
  outline-offset: 2px;
}
.recommendation-card img {
  width: 100%;
  height: 132px;
  object-fit: cover;
  display: block;
}
.recommendation-card__body {
  padding: 13px;
}
.recommendation-card__body h2 {
  margin: 6px 0;
  font-size: 17px;
}
.recommendation-card__body p {
  min-height: 40px;
  margin: 0 0 8px;
  color: #627181;
  font-size: 13px;
}
.recommendation-card__score {
  color: #087f70;
  font-size: 12px;
}
.recommendation-card__actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}
.recommendation-card__actions button {
  flex: 1;
  border: 1px solid #c7d2dd;
  border-radius: 8px;
  background: #fff;
  padding: 7px;
  cursor: pointer;
}
.recommendation-card__actions button:last-child {
  background: #16324a;
  color: #fff;
  border-color: #16324a;
}
.typing,
.chat-error {
  margin: 8px 0;
  color: #627181;
}
.chat-error {
  color: #b42318;
}
.composer {
  position: sticky;
  bottom: 16px;
  margin-top: 16px;
  padding: 14px;
  border: 1px solid #dbe2e8;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 12px 30px rgb(20 39 58 / 12%);
}
.composer label {
  display: block;
  margin-bottom: 8px;
  font-weight: 700;
}
.composer__row {
  display: flex;
  gap: 10px;
}
.composer textarea {
  flex: 1;
  resize: vertical;
  border: 1px solid #c7d2dd;
  border-radius: 10px;
  padding: 10px 12px;
  font: inherit;
}
.composer button {
  width: 92px;
  border: 0;
  border-radius: 10px;
  background: #16324a;
  color: #fff;
  font-weight: 700;
  cursor: pointer;
}
.composer button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.composer small {
  display: block;
  margin-top: 6px;
  color: #7b8794;
}
@media (max-width: 640px) {
  .ai-page {
    width: min(100% - 20px, 1120px);
    padding-top: 24px;
  }
  .ai-page__header {
    display: block;
  }
  .clear-button {
    margin-top: 12px;
  }
  .chat-feed {
    padding: 14px;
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
