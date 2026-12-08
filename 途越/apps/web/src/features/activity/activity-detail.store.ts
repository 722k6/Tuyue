import { ActivityStatus, resolveActivityStatus, type ActivityDto } from '@tuyue/contracts';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { ApiRequestError } from '../../api';
import { fetchActivity } from './activity.api';

/**
 * 活动详情状态（US-ACT-01）。
 *
 * 与车型详情同一套分支：404 走 `notFound` 占位页（活动不存在、或后台撤下未发布），
 * 5xx / 网络错误走 `error` 给重试按钮——两者混在一起，访客会对着「活动不存在」
 * 反复刷新一个只是暂时挂了的接口。
 */
export type ActivityDetailStatus = 'idle' | 'loading' | 'ready' | 'notFound' | 'error';

export const useActivityDetailStore = defineStore('activityDetail', () => {
  const activity = ref<ActivityDto>();
  const status = ref<ActivityDetailStatus>('idle');
  const errorMessage = ref('');
  /** 连续切换活动时旧请求可能后回来，用序号丢弃过期响应，避免详情串台。 */
  let requestSeq = 0;

  const ended = computed(() => {
    if (!activity.value) return false;
    return resolveActivityStatus(activity.value) === ActivityStatus.ENDED;
  });

  const phase = computed(() => {
    if (!activity.value) return ActivityStatus.UPCOMING;
    return resolveActivityStatus(activity.value);
  });

  async function load(id: string): Promise<void> {
    requestSeq += 1;
    const seq = requestSeq;

    status.value = 'loading';
    errorMessage.value = '';
    activity.value = undefined;

    try {
      const detail = await fetchActivity(id);
      if (seq !== requestSeq) return;
      activity.value = detail;
      status.value = 'ready';
    } catch (error) {
      if (seq !== requestSeq) return;
      activity.value = undefined;
      if (error instanceof ApiRequestError && error.status === 404) {
        status.value = 'notFound';
        errorMessage.value = '该活动不存在，或已从官网撤下。';
        return;
      }
      status.value = 'error';
      errorMessage.value = '活动详情加载失败，请稍后重试。';
    }
  }

  return { activity, status, errorMessage, ended, phase, load };
});
