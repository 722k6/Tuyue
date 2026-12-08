import {
  AI_FOLLOWUP_LIMITS,
  AiConversationRole,
  type AiConversationMessage,
  type AiConversationTurn,
  type AiRecommendResponse,
} from '@tuyue/contracts';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { getVisitorId } from '../compare/compare.storage';
import { fetchAiFollowup, fetchAiRecommend } from './ai.api';
import {
  clearStoredConversation,
  readStoredConversation,
  writeStoredConversation,
} from './ai.storage';

function messageId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `message-${Date.now()}-${Math.random()}`;
}

export const useAiConversationStore = defineStore('ai-conversation', () => {
  const restored = readStoredConversation();
  const conversationId = ref<string | null>(restored.conversationId);
  const messages = ref<AiConversationMessage[]>(restored.messages);
  const loading = ref(false);
  const error = ref('');

  const followupHistory = computed<AiConversationTurn[]>(() =>
    messages.value
      .slice(-AI_FOLLOWUP_LIMITS.historyMessages)
      .map(({ role, content }) => ({ role, content })),
  );

  function persist(): void {
    writeStoredConversation({ conversationId: conversationId.value, messages: messages.value });
  }

  function appendAssistant(result: AiRecommendResponse): void {
    messages.value.push({
      id: messageId(),
      role: AiConversationRole.ASSISTANT,
      content: result.message,
      createdAt: new Date().toISOString(),
      recommendations: result.items,
      degraded: result.degraded,
    });
  }

  async function send(raw: string): Promise<void> {
    const content = raw.trim();
    if (!content || loading.value) return;
    error.value = '';
    const history = followupHistory.value;
    const hasConversation = messages.value.length > 0;
    messages.value.push({
      id: messageId(),
      role: AiConversationRole.USER,
      content,
      createdAt: new Date().toISOString(),
    });
    loading.value = true;
    persist();
    try {
      if (hasConversation) {
        const result = await fetchAiFollowup(
          {
            message: content,
            history,
            ...(conversationId.value ? { conversationId: conversationId.value } : {}),
          },
          getVisitorId(),
        );
        conversationId.value = result.conversationId;
        appendAssistant(result);
      } else {
        appendAssistant(await fetchAiRecommend({ query: content }, getVisitorId()));
      }
      persist();
    } catch (reason) {
      error.value = reason instanceof Error ? reason.message : 'AI 服务暂时不可用';
      persist();
    } finally {
      loading.value = false;
    }
  }

  function clear(): void {
    conversationId.value = null;
    messages.value = [];
    error.value = '';
    clearStoredConversation();
  }

  return { conversationId, messages, loading, error, followupHistory, send, clear };
});
