import type { ActivityDto } from '@tuyue/contracts';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isOngoing, useActivityStore } from '../src/features/activity/activity.store';

const published: ActivityDto = {
  id: 'activity-001',
  name: '秋日探索季',
  coverImageUrl: '/mock/activities/activity-001.webp',
  startsAt: '2026-10-01T00:00:00.000Z',
  endsAt: '2026-11-30T23:59:59.000Z',
  summary: '用于联调的固定活动数据。',
  published: true,
};

const draft: ActivityDto = { ...published, id: 'activity-002', name: '未发布活动', published: false };

describe('activity store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.unstubAllGlobals();
  });

  it('loads the activity list from the mock API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, data: [published, draft], requestId: 'req-activity' }),
      }),
    );

    const store = useActivityStore();
    await store.load();

    expect(store.status).toBe('ready');
    expect(store.items.map((item) => item.id)).toEqual(['activity-001', 'activity-002']);
  });

  it('reports an error state when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));

    const store = useActivityStore();
    await store.load();

    expect(store.status).toBe('error');
    expect(store.items).toEqual([]);
  });

  it('counts only published activities inside the time window as ongoing', () => {
    const now = new Date('2026-11-03T12:00:00.000Z');

    expect(isOngoing(published, now)).toBe(true);
    expect(isOngoing(draft, now)).toBe(false);
    expect(isOngoing({ ...published, endsAt: '2026-10-02T00:00:00.000Z' }, now)).toBe(false);
    expect(isOngoing({ ...published, startsAt: '2026-12-01T00:00:00.000Z' }, now)).toBe(false);
  });

  it('groups ongoing before upcoming and drops ended / unpublished activities', async () => {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    const at = (offset: number) => new Date(now + offset * day).toISOString();

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          requestId: 'req-activity',
          // 故意乱序：分组顺序应由状态决定，而不是接口返回顺序
          data: [
            { ...published, id: 'activity-002', name: '冬季试驾周', startsAt: at(5), endsAt: at(9) },
            { ...published, id: 'activity-001', name: '秋日探索季', startsAt: at(-1), endsAt: at(3) },
            { ...published, id: 'activity-003', name: '夏日回馈季', startsAt: at(-10), endsAt: at(-2) },
            { ...published, id: 'activity-004', name: '草稿活动', published: false },
          ],
        }),
      }),
    );

    const store = useActivityStore();
    await store.load();

    expect(store.groups.map((group) => group.status)).toEqual(['ongoing', 'upcoming']);
    expect(store.groups[0]?.items.map((item) => item.id)).toEqual(['activity-001']);
    expect(store.groups[1]?.items.map((item) => item.id)).toEqual(['activity-002']);
  });

  it('renders no group at all when nothing is upcoming or ongoing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          requestId: 'req-activity',
          data: [{ ...published, endsAt: '2026-10-02T00:00:00.000Z' }],
        }),
      }),
    );

    const store = useActivityStore();
    await store.load();

    expect(store.groups).toEqual([]);
  });
});
