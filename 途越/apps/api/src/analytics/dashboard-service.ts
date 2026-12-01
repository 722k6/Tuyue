import { BadRequestException } from '@nestjs/common';
import {
  DASHBOARD_RANGE_DAYS,
  DashboardRange,
  type CarSummary,
  type DashboardMetrics,
  type DashboardPopularCar,
  type DashboardTrendPoint,
} from '@tuyue/contracts';
import { carRepository } from '../car-repository.js';

const DAY_MS = 86_400_000;

/** PRD 3.2.5「热门车型 TOP」，固定取前 10。 */
const MAX_POPULAR_CARS = 10;

export const DASHBOARD_RANGES = Object.values(DashboardRange) as DashboardRange[];

export function parseDashboardRange(raw: unknown): DashboardRange {
  if (raw === undefined || raw === null || raw === '') return DashboardRange.LAST_7_DAYS;
  if (typeof raw === 'string' && (DASHBOARD_RANGES as string[]).includes(raw)) {
    return raw as DashboardRange;
  }
  throw new BadRequestException({
    code: 'INVALID_RANGE',
    message: `range 只支持 ${DASHBOARD_RANGES.join(' / ')}，缺省为 ${DashboardRange.LAST_7_DAYS}`,
  });
}

function startOfUtcDay(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/**
 * 稳定的伪随机抖动：同一天永远得到同一个值。
 * 用 Math.random() 会让每次刷新数字跳动，截图对不上、用例也没法断言。
 */
function wobble(seed: number, span: number): number {
  const value = Math.sin(seed * 12.9898) * 43_758.5453;
  return Math.floor((value - Math.floor(value)) * span);
}

/**
 * 按天构造趋势。种子取「绝对天数」而不是「区间内第几天」，
 * 这样同一日期在 7d、30d、90d 三个视图里的值完全一致，切换区间不会让历史数字变脸。
 */
function buildTrend(days: number, endOfToday: number): DashboardTrendPoint[] {
  const points: DashboardTrendPoint[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const timestamp = endOfToday - offset * DAY_MS;
    const dayNumber = Math.floor(timestamp / DAY_MS);
    const weekday = new Date(timestamp).getUTCDay();
    const isWeekend = weekday === 0 || weekday === 6;
    const pv = 860 + wobble(dayNumber % 997, 640) + (isWeekend ? 210 : 0);
    const uv = Math.round(pv * 0.33) + wobble((dayNumber % 991) + 7, 45);
    points.push({ date: new Date(timestamp).toISOString().slice(0, 10), pv, uv });
  }
  return points;
}

function buildPopularCars(cars: readonly CarSummary[], totalPv: number): DashboardPopularCar[] {
  return cars
    .map((car, index) => ({
      carId: car.id,
      name: car.name,
      // 浏览量按车型热度分权重摊到区间总 PV 上，再叠一点稳定抖动，避免并列看不出排序依据
      views: Math.round(totalPv * ((car.popularityScore ?? 60) / 100) * 0.18) + wobble(index + 3, 120),
    }))
    .sort((a, b) => b.views - a.views)
    .slice(0, MAX_POPULAR_CARS);
}

interface WindowSummary {
  periodStart: string;
  periodEnd: string;
  totalVisits: number;
  uniqueVisitors: number;
  aiUsageCount: number;
  comparisonCount: number;
  activityImpressions: number;
}

/**
 * 各指标相对当日 PV 的基准转化率。
 * 每项再叠一层按日期变化的抖动：如果四项都写死成 PV 的固定比例，
 * 四张卡的环比会永远一样（都是 PV 的涨跌），看板看起来像同一份数据复制了四遍。
 */
const METRIC_RATE = {
  ai: 0.085,
  comparison: 0.058,
  impressions: 0.36,
} as const;

function daySeed(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00.000Z`) / DAY_MS);
}

/**
 * 把一段趋势折算成区间指标。当前周期与上一周期共用这一份口径，
 * 否则环比会变成「两个算法算出来的百分比」，评审时经不起追问。
 */
function summarize(trend: DashboardTrendPoint[]): WindowSummary {
  let totalVisits = 0;
  let aiUsageCount = 0;
  let comparisonCount = 0;
  let activityImpressions = 0;

  for (const point of trend) {
    const seed = daySeed(point.date);
    totalVisits += point.pv;
    aiUsageCount += Math.round(point.pv * (METRIC_RATE.ai + wobble(seed % 983, 55) / 1000));
    comparisonCount += Math.round(
      point.pv * (METRIC_RATE.comparison + wobble((seed % 977) + 11, 45) / 1000),
    );
    activityImpressions += Math.round(
      point.pv * (METRIC_RATE.impressions + wobble((seed % 971) + 23, 170) / 1000),
    );
  }

  const dailyUv = trend.reduce((sum, point) => sum + point.uv, 0);
  const first = trend[0]!;
  const last = trend[trend.length - 1]!;

  return {
    periodStart: `${first.date}T00:00:00.000Z`,
    periodEnd: `${last.date}T23:59:59.999Z`,
    totalVisits,
    // 按天 UV 相加会把重复到访算成新访客，用去重系数折算成区间 UV
    uniqueVisitors: Math.round(dailyUv * 0.58),
    aiUsageCount,
    comparisonCount,
    activityImpressions,
  };
}

/**
 * 看板聚合（US-ADM-50）。
 *
 * 指标口径统一写在服务端：PV 是区间内每天的浏览量之和，UV 是区间去重访客数
 * （按天 UV 之和高估了重复到访，用 0.58 的去重系数折算），两者不可相加。
 * 环比取「紧邻的等长窗口」，同样由 buildTrend 生成，所以同一日期在
 * 7d / 30d / 90d 三个视图里的数值一致，切换区间不会让历史数字变脸。
 * 将来接真实埋点表时只需替换 buildTrend 的数据源，接口契约与前端不用动。
 */
export function buildDashboardMetrics(range: DashboardRange, now: Date = new Date()): DashboardMetrics {
  const days = DASHBOARD_RANGE_DAYS[range];
  const today = startOfUtcDay(now);

  const trend = buildTrend(days, today);
  const current = summarize(trend);
  const previous = summarize(buildTrend(days, today - days * DAY_MS));

  return {
    range,
    ...current,
    trend,
    popularCars: buildPopularCars(carRepository.listPublished(), current.totalVisits),
    comparison: previous,
  };
}
