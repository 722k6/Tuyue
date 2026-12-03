import {
  DashboardRange,
  type DashboardMetrics,
  type DashboardTrendPoint,
} from '@tuyue/contracts';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { fetchDashboard } from './dashboard.api';

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface DashboardKpi {
  key: keyof Pick<
    DashboardMetrics,
    'totalVisits' | 'aiUsageCount' | 'comparisonCount' | 'activityImpressions'
  >;
  label: string;
  value: number;
  /**
   * 环比上一等长周期的变化百分比。
   * 没有基数（老接口 / 上期为 0）时为 null，前端显示「—」而不是假的 0%。
   */
  deltaPercent: number | null;
  /** 该项占区间总访问量的百分比；访问量自己就是分母，给 null。 */
  shareOfVisits: number | null;
}

/** 热门车型榜的展示行：把接口数据算成百分比宽度，模板里只负责渲染。 */
export interface PopularCarRow {
  carId: string;
  name: string;
  views: number;
  sharePercent: number;
}

export const DEFAULT_DASHBOARD_RANGE = DashboardRange.LAST_7_DAYS;

export const useDashboardStore = defineStore('dashboard', () => {
  const metrics = ref<DashboardMetrics | null>(null);
  const status = ref<LoadStatus>('idle');
  const range = ref<DashboardRange>(DEFAULT_DASHBOARD_RANGE);

  /** 环比：拿同一指标的上期绝对值折算百分比，上期为 0 或缺失时不编数字。 */
  function deltaPercentOf(
    key: keyof Pick<
      DashboardMetrics,
      'totalVisits' | 'aiUsageCount' | 'comparisonCount' | 'activityImpressions'
    >,
    value: number,
  ): number | null {
    const base = metrics.value?.comparison?.[key];
    if (typeof base !== 'number' || base <= 0) return null;
    return ((value - base) / base) * 100;
  }

  const kpis = computed<DashboardKpi[]>(() => {
    if (!metrics.value) return [];
    const rows = [
      { key: 'totalVisits', label: '总访问量', value: metrics.value.totalVisits },
      { key: 'aiUsageCount', label: 'AI 使用次数', value: metrics.value.aiUsageCount },
      { key: 'comparisonCount', label: '车型对比次数', value: metrics.value.comparisonCount },
      { key: 'activityImpressions', label: '活动曝光', value: metrics.value.activityImpressions },
    ] as const;

    return rows.map((row) => ({
      ...row,
      deltaPercent: deltaPercentOf(row.key, row.value),
      // 副行统一给「占访问量多少」：四张卡看起来一样高，读者也能横向比较各功能的使用密度
      shareOfVisits:
        row.key === 'totalVisits' || metrics.value!.totalVisits <= 0
          ? null
          : (row.value / metrics.value!.totalVisits) * 100,
    }));
  });

  /** PV 是区间浏览量合计，UV 是同区间去重访客数，两者口径不同，不能相加。 */
  const traffic = computed(() => ({
    pv: metrics.value?.totalVisits ?? 0,
    uv: metrics.value?.uniqueVisitors ?? 0,
  }));

  /** 人均访问次数 = PV / UV：区分「人少但来得勤」和「人多但只看一眼」。 */
  const visitsPerVisitor = computed(() => {
    const { pv, uv } = traffic.value;
    return uv > 0 ? pv / uv : 0;
  });

  const trend = computed<DashboardTrendPoint[]>(() => metrics.value?.trend ?? []);

  const popularCars = computed<PopularCarRow[]>(() => {
    const list = metrics.value?.popularCars ?? [];
    const max = list.reduce((peak, car) => Math.max(peak, car.views), 0);
    return list.map((car) => ({
      carId: car.carId,
      // 老接口只有 carId，兜底用它做展示，避免出现空行
      name: car.name ?? car.carId,
      views: car.views,
      sharePercent: max > 0 ? Math.round((car.views / max) * 100) : 0,
    }));
  });

  const periodLabel = computed(() => {
    if (!metrics.value) return '';
    return `${metrics.value.periodStart.slice(0, 10)} ~ ${metrics.value.periodEnd.slice(0, 10)}`;
  });

  /** 页面副标题用：区间天数 + 环比对照的那段时间，避免只看到一个孤立百分比。 */
  const periodDays = computed(() => metrics.value?.trend?.length ?? 0);

  const comparisonLabel = computed(() => {
    const comparison = metrics.value?.comparison;
    if (!comparison) return '';
    return `${comparison.periodStart.slice(0, 10)} ~ ${comparison.periodEnd.slice(0, 10)}`;
  });

  async function load(nextRange?: DashboardRange): Promise<void> {
    if (nextRange) range.value = nextRange;
    status.value = 'loading';
    try {
      metrics.value = await fetchDashboard(range.value);
      status.value = 'ready';
    } catch {
      metrics.value = null;
      status.value = 'error';
    }
  }

  return {
    metrics,
    status,
    range,
    kpis,
    traffic,
    visitsPerVisitor,
    trend,
    popularCars,
    periodLabel,
    periodDays,
    comparisonLabel,
    load,
  };
});
