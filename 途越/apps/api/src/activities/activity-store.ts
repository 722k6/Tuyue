import { BadRequestException, Injectable } from '@nestjs/common';
import {
  validateActivityDraft,
  type ActivityDraftInput,
  type ActivityDto,
  type HomeBanner,
} from '@tuyue/contracts';
import { mockActivities } from '@tuyue/test-utils';
import { randomUUID } from 'node:crypto';

function assertActivity(input: ActivityDraftInput): void {
  const errors = validateActivityDraft(input);
  if (errors.length > 0) {
    throw new BadRequestException({
      code: 'ACTIVITY_VALIDATION_FAILED',
      message: errors[0]?.message ?? '活动信息校验未通过',
      details: errors,
    });
  }
}

/**
 * 活动数据仓库（US-ADM-30）。
 *
 * 与 CarStore 一致采用内存 Map；前台 listPublic 过滤「未发布」和「已到期」，
 * 实现到期自动下架，无需额外的定时任务。
 */
@Injectable()
export class ActivityStore {
  private readonly activities = new Map<string, ActivityDto>();

  constructor() {
    this.reset();
  }

  reset(seed: readonly ActivityDto[] = mockActivities): void {
    this.activities.clear();
    for (const activity of seed) {
      this.activities.set(activity.id, { ...activity });
    }
  }

  list(): ActivityDto[] {
    return [...this.activities.values()]
      .sort((left, right) => right.startsAt.localeCompare(left.startsAt))
      .map((activity) => ({ ...activity }));
  }

  /**
   * 前台可见：已发布的活动。
   *
   * 默认只返回尚未到期的（US-ADM-30 到期自动下架）；活动列表页需要「已结束」分组时
   * 传 `includeEnded=true`，把已发布但已过期的历史活动也带上（US-ACT-01）。
   */
  listPublic(includeEnded = false, now: Date = new Date()): ActivityDto[] {
    const time = now.getTime();
    return [...this.activities.values()]
      .filter(
        (activity) =>
          activity.published && (includeEnded || new Date(activity.endsAt).getTime() >= time),
      )
      .sort((left, right) => right.startsAt.localeCompare(left.startsAt))
      .map((activity) => ({ ...activity }));
  }

  /** 前台详情：已发布活动可查看（含已结束）；未发布或不存在返回 null。 */
  findPublic(id: string): ActivityDto | null {
    const activity = this.activities.get(id);
    if (!activity || !activity.published) return null;
    return { ...activity };
  }

  /** 首页轮播只读取已发布、未到期且显式开启 banner 的活动。 */
  listHomeBanners(now: Date = new Date()): HomeBanner[] {
    return this.listPublic(false, now)
      .filter((activity) => activity.showOnHomeBanner && activity.bannerImageUrl)
      .map((activity) => ({
        id: activity.id,
        name: activity.name,
        imageUrl: activity.bannerImageUrl!,
        link: activity.bannerLink?.trim() || `/activities/${activity.id}`,
        order: activity.bannerOrder ?? 0,
      }))
      .sort((left, right) => left.order - right.order || left.id.localeCompare(right.id));
  }

  find(id: string): ActivityDto | null {
    const activity = this.activities.get(id);
    return activity ? { ...activity } : null;
  }

  create(input: ActivityDraftInput): ActivityDto {
    assertActivity(input);
    const activity: ActivityDto = {
      id: `activity-${randomUUID()}`,
      name: input.name.trim(),
      coverImageUrl: input.coverImageUrl.trim(),
      startsAt: new Date(input.startsAt).toISOString(),
      endsAt: new Date(input.endsAt).toISOString(),
      summary: input.summary.trim(),
      published: Boolean(input.published),
      showOnHomeBanner: Boolean(input.showOnHomeBanner),
      bannerImageUrl: input.bannerImageUrl?.trim() ?? '',
      bannerLink: input.bannerLink?.trim() ?? '',
      bannerOrder: input.bannerOrder ?? 0,
    };
    this.activities.set(activity.id, activity);
    return { ...activity };
  }

  update(id: string, input: ActivityDraftInput): ActivityDto | null {
    const current = this.activities.get(id);
    if (!current) return null;
    assertActivity(input);
    const updated: ActivityDto = {
      ...current,
      name: input.name.trim(),
      coverImageUrl: input.coverImageUrl.trim(),
      startsAt: new Date(input.startsAt).toISOString(),
      endsAt: new Date(input.endsAt).toISOString(),
      summary: input.summary.trim(),
      published: Boolean(input.published),
      showOnHomeBanner: Boolean(input.showOnHomeBanner),
      bannerImageUrl: input.bannerImageUrl?.trim() ?? '',
      bannerLink: input.bannerLink?.trim() ?? '',
      bannerOrder: input.bannerOrder ?? 0,
    };
    this.activities.set(id, updated);
    return { ...updated };
  }

  remove(id: string): boolean {
    return this.activities.delete(id);
  }
}
