import type { ActivityDto } from '@tuyue/contracts';
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { ApiRequestError } from '../../api';
import { fetchActivity } from './activity.api';

/** 活动详情状态；`notFound` 与接口错误的处理方式不同（前者渲染占位页，后者可重试）。 */
export type ActivityDetailStatus = 'idle' | 'loading' | 'ready' | 'notFound' | 'error';

export const useActivityDetailStore = defineStore('activityDetail', () => {
  const activity = ref<ActivityDto>();
  const status = ref<ActivityDetailStatus>('idle');
  const errorMessage = ref('');
  let requestSeq = 0;

  async function load(id: string): Promise<void> {
    requestSeq += 1;
    const seq = requestSeq;

    status.value = 'loading';
    errorMessage.value = '';
    activity.value = undefined;

    try {
      const data = await fetchActivity(id);
      if (seq !== requestSeq) return;
      activity.value = data;
      status.value = 'ready';
    } catch (error) {
      if (seq !== requestSeq) return;
      activity.value = undefined;
      if (error instanceof ApiRequestError && error.status === 404) {
        status.value = 'notFound';
        errorMessage.value = '该活动不存在，或已停止展示。';
        return;
      }
      status.value = 'error';
      errorMessage.value = '活动详情加载失败，请稍后重试。';
    }
  }

  return { activity, status, errorMessage, load };
});
