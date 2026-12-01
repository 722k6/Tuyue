import type { DashboardMetrics } from '@tuyue/contracts';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDashboardStore } from '../src/features/dashboard/dashboard.store';

const metrics: DashboardMetrics = {
  periodStart: '2026-10-27T00:00:00.000Z',
  periodEnd: '2026-11-03T00:00:00.000Z',
  totalVisits: 12_480,
  aiUsageCount: 1_236,
  comparisonCount: 842,
  activityImpressions: 5_310,
  popularCars: [{ carId: 'ty-suv-001', views: 3_120 }],
};

describe('dashboard store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.unstubAllGlobals();
  });

  it('maps the metrics into four fixed KPI cards', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, data: metrics, requestId: 'req-dashboard' }),
      }),
    );

    const store = useDashboardStore();
    await store.load();

    expect(store.status).toBe('ready');
    expect(store.kpis.map((kpi) => kpi.label)).toEqual([
      '总访问量',
      'AI 使用次数',
      '车型对比次数',
      '活动曝光',
    ]);
    expect(store.kpis.map((kpi) => kpi.value)).toEqual([12_480, 1_236, 842, 5_310]);
    expect(store.popularCars[0]?.carId).toBe('ty-suv-001');
    // 老接口只有 carId，展示名要兜底，否则榜单会出现空行
    expect(store.popularCars[0]?.name).toBe('ty-suv-001');
  });

  it('requests the selected range and keeps PV / UV apart', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: { ...metrics, range: '30d', uniqueVisitors: 3_200 },
        requestId: 'req-dashboard',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const store = useDashboardStore();
    expect(store.range).toBe('7d');
    await store.load();
    expect(fetchMock.mock.calls[0]?.[0]).toContain('range=7d');

    await store.load('30d');

    expect(store.range).toBe('30d');
    expect(fetchMock.mock.calls[1]?.[0]).toContain('range=30d');
    expect(store.traffic).toEqual({ pv: 12_480, uv: 3_200 });
    expect(store.periodLabel).toBe('2026-10-27 ~ 2026-11-03');
  });

  it('turns the popular car list into bar widths relative to the top car', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            ...metrics,
            popularCars: [
              { carId: 'ty-suv-001', name: '途越远行', views: 3_120 },
              { carId: 'ty-ev-001', name: '途越星驰', views: 1_560 },
            ],
          },
          requestId: 'req-dashboard',
        }),
      }),
    );

    const store = useDashboardStore();
    await store.load();

    expect(store.popularCars).toEqual([
      { carId: 'ty-suv-001', name: '途越远行', views: 3_120, sharePercent: 100 },
      { carId: 'ty-ev-001', name: '途越星驰', views: 1_560, sharePercent: 50 },
    ]);
  });

  it('keeps the dashboard empty when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));

    const store = useDashboardStore();
    await store.load();

    expect(store.status).toBe('error');
    expect(store.kpis).toEqual([]);
    expect(store.popularCars).toEqual([]);
  });

  it('turns the previous period into a period-over-period delta', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            ...metrics,
            uniqueVisitors: 3_200,
            comparison: {
              periodStart: '2026-10-20T00:00:00.000Z',
              periodEnd: '2026-10-26T23:59:59.999Z',
              totalVisits: 12_000,
              uniqueVisitors: 3_000,
              aiUsageCount: 1_200,
              comparisonCount: 842,
              activityImpressions: 5_000,
            },
          },
          requestId: 'req-dashboard',
        }),
      }),
    );

    const store = useDashboardStore();
    await store.load();

    const [visits, ai, comparison, impressions] = store.kpis;
    expect(visits?.deltaPercent).toBeCloseTo(4, 5);
    expect(ai?.deltaPercent).toBeCloseTo(3, 5);
    // 上期与本期相同 → 0%，显示「持平」而不是消失
    expect(comparison?.deltaPercent).toBe(0);
    expect(impressions?.deltaPercent).toBeCloseTo(6.2, 5);
    expect(store.comparisonLabel).toBe('2026-10-20 ~ 2026-10-26');
    // PV / UV 都是区间合计，人均访问次数用它俩折算
    expect(store.visitsPerVisitor).toBeCloseTo(3.9, 5);
    // 副行统一给「占访问量多少」，访问量自己当分母时没有意义
    expect(visits?.shareOfVisits).toBeNull();
    expect(ai?.shareOfVisits).toBeCloseTo(9.9, 1);
  });

  it('leaves the delta empty when the API has no previous period', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, data: metrics, requestId: 'req-dashboard' }),
      }),
    );

    const store = useDashboardStore();
    await store.load();

    // 老接口没有 comparison：不编 0%，交给页面显示「—」
    expect(store.kpis.map((kpi) => kpi.deltaPercent)).toEqual([null, null, null, null]);
    expect(store.comparisonLabel).toBe('');
  });
});
