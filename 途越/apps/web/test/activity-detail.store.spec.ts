import type { ActivityDto } from '@tuyue/contracts';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useActivityDetailStore } from '../src/features/activity/activity-detail.store';

const day = 24 * 60 * 60 * 1000;
const at = (offset: number) => new Date(Date.now() + offset * day).toISOString();

const ongoing: ActivityDto = {
  id: 'activity-001',
  name: '秋日探索季',
  coverImageUrl: '/mock/activities/activity-001.webp',
  startsAt: at(-3),
  endsAt: at(10),
  summary: '全系车型深度试驾。',
  published: true,
};

function stubFetch(response: { status?: number; body?: unknown }): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      response.status && response.status >= 400
        ? { ok: false, status: response.status }
        : {
            ok: true,
            json: async () => ({ success: true, requestId: 'req-activity', data: response.body }),
          },
    ),
  );
}

describe('activity detail store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.unstubAllGlobals();
  });

  it('loads an activity detail', async () => {
    stubFetch({ body: ongoing });

    const store = useActivityDetailStore();
    await store.load(ongoing.id);

    expect(store.status).toBe('ready');
    expect(store.activity?.name).toBe('秋日探索季');
    expect(store.ended).toBe(false);
  });

  it('keeps ended activities readable, but flags them as ended', async () => {
    stubFetch({ body: { ...ongoing, id: 'activity-003', startsAt: at(-10), endsAt: at(-2) } });

    const store = useActivityDetailStore();
    await store.load('activity-003');

    expect(store.status).toBe('ready');
    expect(store.ended).toBe(true);
    expect(store.phase).toBe('ended');
  });

  it('turns a 404 into notFound so the page can render the placeholder', async () => {
    stubFetch({ status: 404 });

    const store = useActivityDetailStore();
    await store.load('activity-not-exist');

    expect(store.status).toBe('notFound');
    expect(store.activity).toBeUndefined();
  });

  it('keeps 5xx retryable instead of pretending the activity is gone', async () => {
    stubFetch({ status: 503 });

    const store = useActivityDetailStore();
    await store.load(ongoing.id);

    expect(store.status).toBe('error');
    expect(store.errorMessage).toContain('加载失败');
  });
});
