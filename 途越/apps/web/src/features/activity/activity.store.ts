import type { ActivityDto } from '@tuyue/contracts';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { LoadStatus } from '../../shared/load-status';
import { fetchActivities } from './activity.api';

export function isOngoing(activity: ActivityDto, now: Date = new Date()): boolean {
  const startsAt = new Date(activity.startsAt);
  const endsAt = new Date(activity.endsAt);
  return activity.published && startsAt <= now && endsAt >= now;
}

/** 已发布且已过结束时间 → 归入「已结束」分组（US-ACT-01）。 */
export function isEnded(activity: ActivityDto, now: Date = new Date()): boolean {
  return activity.published && new Date(activity.endsAt) < now;
}

export const useActivityStore = defineStore('activity', () => {
  const items = ref<ActivityDto[]>([]);
  const status = ref<LoadStatus>('idle');

  const ongoing = computed(() => items.value.filter((item) => isOngoing(item)));
  /** 「进行中」分组：已发布且尚未结束（含即将开始）。 */
  const current = computed(() => items.value.filter((item) => !isEnded(item)));
  /** 「已结束」分组。 */
  const ended = computed(() => items.value.filter((item) => isEnded(item)));

  async function load(): Promise<void> {
    status.value = 'loading';
    try {
      items.value = await fetchActivities(true);
      status.value = 'ready';
    } catch {
      status.value = 'error';
    }
  }

  return { items, status, ongoing, current, ended, load };
});
