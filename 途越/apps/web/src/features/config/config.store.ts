import type { AppConfigItem, QuoteResult } from '@tuyue/contracts';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { ApiRequestError, webApi } from '../../api';
import type { LoadStatus } from '../../shared/load-status';

/** 按选中项累加价格（单位：分）。只统计确实存在于配置项里的 id。 */
export function sumSelectedPrice(items: AppConfigItem[], selectedIds: readonly string[]): number {
  const wanted = new Set(selectedIds);
  return items.reduce((total, item) => (wanted.has(item.id) ? total + item.priceCents : total), 0);
}

export type QuoteStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * 前台在线选配状态（US-CFG-01）。
 *
 * 颜色 / 内饰单选，配置包多选；前端实时合计只是「预览」，
 * 真正下单金额以后端 `POST /v1/configs/quote` 二次计算的结果为准（防篡改）。
 */
export const useConfigStore = defineStore('config', () => {
  const items = ref<AppConfigItem[]>([]);
  const status = ref<LoadStatus>('idle');

  const colorId = ref('');
  const interiorId = ref('');
  const packageIds = ref<string[]>([]);

  const quote = ref<QuoteResult>();
  const quoteStatus = ref<QuoteStatus>('idle');
  const quoteError = ref('');

  const colors = computed(() => items.value.filter((item) => item.type === 'color'));
  const interiors = computed(() => items.value.filter((item) => item.type === 'interior'));
  const packages = computed(() => items.value.filter((item) => item.type === 'package'));

  const selectedIds = computed(() =>
    [colorId.value, interiorId.value, ...packageIds.value].filter((id) => id !== ''),
  );
  const optionsPriceCents = computed(() => sumSelectedPrice(items.value, selectedIds.value));

  function resetSelection(): void {
    colorId.value = '';
    interiorId.value = '';
    packageIds.value = [];
    quote.value = undefined;
    quoteStatus.value = 'idle';
    quoteError.value = '';
  }

  async function load(): Promise<void> {
    status.value = 'loading';
    try {
      const response = await webApi.configs();
      items.value = response.data;
      status.value = 'ready';
    } catch {
      status.value = 'error';
    }
  }

  /** 提交到后端按实时价重算；金额一律以返回结果为准。 */
  async function submitQuote(carId: string): Promise<void> {
    quoteStatus.value = 'loading';
    quoteError.value = '';
    try {
      const response = await webApi.quote({ carId, optionIds: selectedIds.value });
      quote.value = response.data;
      quoteStatus.value = 'ready';
    } catch (error) {
      quote.value = undefined;
      quoteStatus.value = 'error';
      quoteError.value =
        error instanceof ApiRequestError && error.status === 404
          ? '该车型当前不可选配报价。'
          : '报价计算失败，请稍后重试。';
    }
  }

  return {
    items,
    status,
    colors,
    interiors,
    packages,
    colorId,
    interiorId,
    packageIds,
    selectedIds,
    optionsPriceCents,
    quote,
    quoteStatus,
    quoteError,
    resetSelection,
    load,
    submitQuote,
  };
});
