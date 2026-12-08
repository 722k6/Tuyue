import { ActivityStatus, resolveActivityStatus, type ActivityDto } from '@tuyue/contracts';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { LoadStatus } from '../../shared/load-status';
import { fetchActivities } from './activity.api';

export function isOngoing(activity: ActivityDto, now: Date = new Date()): boolean {
  const startsAt = new Date(activity.startsAt);
  const endsAt = new Date(activity.endsAt);
  return activity.published && startsAt <= now && endsAt >= now;
}

export interface ActivityGroup {
  status: ActivityStatus;
  title: string;
  items: ActivityDto[];
}

/** 前台只看「进行中 / 即将开始」两类；已结束由后端列表过滤，不做第三组。 */
function pickByStatus(
  list: readonly ActivityDto[],
  target: ActivityStatus,
  now: Date,
): ActivityDto[] {
  return list.filter((item) => item.published && resolveActivityStatus(item, now) === target);
}

export const useActivityStore = defineStore('activity', () => {
  const items = ref<ActivityDto[]>([]);
  const status = ref<LoadStatus>('idle');

  const ongoing = computed(() => items.value.filter((item) => isOngoing(item)));

  const upcoming = computed(() => pickByStatus(items.value, ActivityStatus.UPCOMING, new Date()));

  /**
   * 分组结果供列表页渲染。
   *
   * 空分组直接丢掉：一个「即将开始（0）」的标题比没有标题更让人以为页面坏了。
   * 状态判定复用 contracts 的 resolveActivityStatus，和后台列表保持同一套口径。
   */
  const groups = computed<ActivityGroup[]>(() =>
    [
      { status: ActivityStatus.ONGOING, title: '进行中', items: ongoing.value },
      { status: ActivityStatus.UPCOMING, title: '即将开始', items: upcoming.value },
    ].filter((group) => group.items.length > 0),
  );

  async function load(): Promise<void> {
    status.value = 'loading';
    try {
      items.value = await fetchActivities();
      status.value = 'ready';
    } catch {
      status.value = 'error';
    }
  }

  return { items, status, ongoing, upcoming, groups, load };
});
