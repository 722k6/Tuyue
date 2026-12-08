import type { AiConversationMessage } from '@tuyue/contracts';

export const AI_CONVERSATION_STORAGE_KEY = 'tuyue.ai.conversation.v1';

export interface StoredAiConversation {
  conversationId: string | null;
  messages: AiConversationMessage[];
}

const emptyConversation = (): StoredAiConversation => ({ conversationId: null, messages: [] });

function localStore(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readStoredConversation(): StoredAiConversation {
  const raw = localStore()?.getItem(AI_CONVERSATION_STORAGE_KEY);
  if (!raw) return emptyConversation();
  try {
    const parsed = JSON.parse(raw) as Partial<StoredAiConversation>;
    if (!Array.isArray(parsed.messages)) return emptyConversation();
    const messages = parsed.messages.filter((item): item is AiConversationMessage =>
      Boolean(
        item &&
        typeof item.id === 'string' &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.content === 'string' &&
        typeof item.createdAt === 'string',
      ),
    );
    return {
      conversationId: typeof parsed.conversationId === 'string' ? parsed.conversationId : null,
      messages,
    };
  } catch {
    return emptyConversation();
  }
}

export function writeStoredConversation(conversation: StoredAiConversation): void {
  localStore()?.setItem(AI_CONVERSATION_STORAGE_KEY, JSON.stringify(conversation));
}

export function clearStoredConversation(): void {
  localStore()?.removeItem(AI_CONVERSATION_STORAGE_KEY);
}
