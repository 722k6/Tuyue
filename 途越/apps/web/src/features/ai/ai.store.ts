import {
  AI_RECOMMEND_LIMITS,
  type AiRecommendItem,
  type AiRecommendProviderName,
  type AiRecommendRequest,
} from '@tuyue/contracts';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { getVisitorId } from '../compare/compare.storage';
import type { LoadStatus } from '../../shared/load-status';
import { AiRecommendApiError, fetchAiRecommend } from './ai.api';

/** 万元 → 分。与车型价格同口径（1 万元 = 1_000_000 分），页面只让用户填万元。 */
const CENT_PER_WAN = 1_000_000;

/**
 * 表单里预算用字符串存，而不是 number。
 *
 * 用 number 的话「用户清空了输入框」和「用户输了 0」在 `v-model.number` 下都是空串/0，
 * 分不清「不限预算」和「预算 0 万」，提交时就会给后端塞一个不该有的 0。
 */
export interface AiRecommendForm {
  query: string;
  budgetMinWan: string;
  budgetMaxWan: string;
}

function emptyForm(): AiRecommendForm {
  return { query: '', budgetMinWan: '', budgetMaxWan: '' };
}

function parseWanToCents(raw: string): number | undefined {
  const text = raw.trim();
  if (!text) return undefined;
  const wan = Number(text);
  if (!Number.isFinite(wan) || wan < 0) return Number.NaN;
  return Math.round(wan * CENT_PER_WAN);
}

/**
 * AI 选车推荐（US-AI-02）。
 *
 * 这一层只做三件事：收窄输入、发一次请求、把服务端结论原样留给页面。
 * 理由（reasons）不做任何前端加工——缺哪一维就让它缺着，
 * 由卡片按维度占位，绝不在前端补一句「综合表现均衡」这种编出来的卖点。
 */
export const useAiRecommendStore = defineStore('aiRecommend', () => {
  const form = ref<AiRecommendForm>(emptyForm());
  const status = ref<LoadStatus>('idle');
  const items = ref<AiRecommendItem[]>([]);
  const message = ref('');
  const degraded = ref(false);
  const provider = ref<AiRecommendProviderName | null>(null);
  /** 表单校验失败的原因；与 `errorMessage`（接口失败）分开，页面提示的位置不一样。 */
  const formError = ref('');
  const errorMessage = ref('');

  const hasResult = computed(() => status.value === 'ready');
  const isEmptyResult = computed(() => hasResult.value && items.value.length === 0);
  const canSubmit = computed(() => status.value !== 'loading');

  function validate(current: AiRecommendForm): AiRecommendRequest | string {
    const query = current.query.trim();
    const { min, max } = AI_RECOMMEND_LIMITS.query;
    if (query.length < min) return '请先描述你的购车需求';
    if (query.length > max) return `需求描述最长 ${max} 个字符`;

    const budgetMinCents = parseWanToCents(current.budgetMinWan);
    const budgetMaxCents = parseWanToCents(current.budgetMaxWan);
    if (Number.isNaN(budgetMinCents)) return '预算下限请填写不小于 0 的数字';
    if (Number.isNaN(budgetMaxCents)) return '预算上限请填写不小于 0 的数字';
    if (
      budgetMinCents !== undefined &&
      budgetMaxCents !== undefined &&
      budgetMinCents > budgetMaxCents
    ) {
      return '预算下限不能高于上限';
    }

    return {
      query,
      ...(budgetMinCents !== undefined ? { budgetMinCents } : {}),
      ...(budgetMaxCents !== undefined ? { budgetMaxCents } : {}),
    };
  }

  async function submit(): Promise<void> {
    if (status.value === 'loading') return;

    const payload = validate(form.value);
    if (typeof payload === 'string') {
      formError.value = payload;
      return;
    }

    formError.value = '';
    errorMessage.value = '';
    status.value = 'loading';
    try {
      const result = await fetchAiRecommend(payload, getVisitorId());
      items.value = result.items;
      message.value = result.message;
      degraded.value = result.degraded;
      provider.value = result.provider;
      status.value = 'ready';
    } catch (error) {
      items.value = [];
      message.value = '';
      degraded.value = false;
      provider.value = null;
      errorMessage.value =
        error instanceof AiRecommendApiError ? error.message : '网络异常，请稍后重试';
      status.value = 'error';
    }
  }

  /** 重试只重发上一次的表单内容，不清空用户已经写好的需求。 */
  async function retry(): Promise<void> {
    if (status.value === 'error') status.value = 'idle';
    await submit();
  }

  function reset(): void {
    form.value = emptyForm();
    status.value = 'idle';
    items.value = [];
    message.value = '';
    degraded.value = false;
    provider.value = null;
    formError.value = '';
    errorMessage.value = '';
  }

  return {
    form,
    status,
    items,
    message,
    degraded,
    provider,
    formError,
    errorMessage,
    hasResult,
    isEmptyResult,
    canSubmit,
    submit,
    retry,
    reset,
  };
});
