import { setActivePinia, createPinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  AI_CONVERSATION_STORAGE_KEY,
  readStoredConversation,
  writeStoredConversation,
} from '../src/features/ai/ai.storage';
import { useAiConversationStore } from '../src/features/ai/ai.conversation.store';

describe('US-AI-03 会话恢复', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
  });

  it('刷新后从 localStorage 恢复会话', () => {
    writeStoredConversation({
      conversationId: 'conversation-restore',
      messages: [
        { id: 'm1', role: 'user', content: '预算 20 万', createdAt: '2026-12-07T00:00:00.000Z' },
        {
          id: 'm2',
          role: 'assistant',
          content: '已找到车型',
          createdAt: '2026-12-07T00:00:01.000Z',
        },
      ],
    });

    const restored = readStoredConversation();
    expect(restored.conversationId).toBe('conversation-restore');
    expect(restored.messages).toHaveLength(2);
    expect(localStorage.getItem(AI_CONVERSATION_STORAGE_KEY)).toContain('conversation-restore');
  });

  it('构造追问上下文时只取最近 10 条消息', () => {
    const store = useAiConversationStore();
    store.messages = Array.from({ length: 12 }, (_, index) => ({
      id: `m${index}`,
      role: index % 2 === 0 ? ('user' as const) : ('assistant' as const),
      content: `消息 ${index + 1}`,
      createdAt: new Date(2026, 11, 7, 0, 0, index).toISOString(),
    }));

    const history = store.followupHistory;
    expect(history).toHaveLength(10);
    expect(history[0]?.content).toBe('消息 3');
    expect(history[9]?.content).toBe('消息 12');
  });
});
