import {
  AI_RECOMMEND_REASON_LABEL,
  AiReasonDimension,
  type AiRecommendReason,
  type CarDetail,
} from '@tuyue/contracts';

/**
 * 推荐理由（US-AI-02）。
 *
 * 四维：动力 / 能耗 / 空间 / 价格。原则只有一条——**只读车型库已有字段**：
 * 参数表里没有的维度就不下发，由前台渲染占位（「参数待补充」），
 * 绝不为了凑满四个标签编数字（PRD：AI 不虚构数据）。
 */
export interface BudgetWindow {
  /** 预算下限，单位分。 */
  minCents?: number;
  /** 预算上限，单位分。 */
  maxCents?: number;
}

const CENT_PER_WAN = 1_000_000;

/** 价格统一按「万元」展示，整数不带小数点：18.98 万 / 20 万 / 18.5 万。 */
export function formatWan(cents: number): string {
  const wan = cents / CENT_PER_WAN;
  if (Number.isInteger(wan)) return String(wan);
  return String(Number(wan.toFixed(2)));
}

interface Threshold {
  /** 达到该值即得对应分数。 */
  at: number;
  score: number;
}

/** 数值越大越好的一档式打分，按 at 从高到低匹配。 */
function tierHigher(value: number, levels: readonly Threshold[], floor: number): number {
  return levels.find((level) => value >= level.at)?.score ?? floor;
}

/** 数值越小越好（零百加速、油耗）的一档式打分，按 at 从低到高匹配。 */
function tierLower(value: number, levels: readonly Threshold[], floor: number): number {
  return levels.find((level) => value <= level.at)?.score ?? floor;
}

function parameter(car: CarDetail, codes: readonly string[]) {
  for (const code of codes) {
    const hit = car.parameters.find((item) => item.code === code);
    if (hit) return hit;
  }
  return undefined;
}

function parameterNumber(car: CarDetail, codes: readonly string[]): number | undefined {
  const hit = parameter(car, codes);
  if (!hit) return undefined;
  const value = Number.parseFloat(hit.value.replace(/[^\d.]/g, ''));
  return Number.isFinite(value) ? value : undefined;
}

function powerReason(car: CarDetail): AiRecommendReason | undefined {
  const kw = parameterNumber(car, ['power', 'maxPower']);
  const acceleration = parameterNumber(car, ['acceleration', 'zeroToHundred']);

  const parts: string[] = [];
  if (kw !== undefined) parts.push(`${kw}kW`);
  if (acceleration !== undefined) parts.push(`${acceleration}s 破百`);
  if (parts.length === 0) return undefined;

  // 有零百加速就按加速排，没有则退回最大功率；两者都缺时上面已经返回 undefined。
  const score =
    acceleration !== undefined
      ? tierLower(
          acceleration,
          [
            { at: 6, score: 92 },
            { at: 8, score: 82 },
            { at: 10, score: 72 },
          ],
          62,
        )
      : tierHigher(
          kw ?? 0,
          [
            { at: 200, score: 88 },
            { at: 150, score: 78 },
            { at: 100, score: 70 },
          ],
          62,
        );

  return {
    dimension: AiReasonDimension.POWER,
    label: AI_RECOMMEND_REASON_LABEL[AiReasonDimension.POWER],
    detail: parts.join(' · '),
    score,
  };
}

/**
 * 能耗维度。燃油车读百公里油耗，纯电读 CLTC 续航，混动读综合续航。
 * 三者都没有时返回 undefined —— 当前车型库确实没有油耗参数，
 * 这一维由前台占位，不拿电池容量硬凑。
 */
function consumptionReason(car: CarDetail): AiRecommendReason | undefined {
  const consumption = parameterNumber(car, ['consumption', 'fuelConsumption']);
  if (consumption !== undefined) {
    return {
      dimension: AiReasonDimension.CONSUMPTION,
      label: AI_RECOMMEND_REASON_LABEL[AiReasonDimension.CONSUMPTION],
      detail: `油耗 ${consumption}L/100km`,
      score: tierLower(
        consumption,
        [
          { at: 5, score: 90 },
          { at: 7, score: 82 },
          { at: 9, score: 74 },
        ],
        66,
      ),
    };
  }

  const range = parameterNumber(car, ['range']);
  if (range !== undefined) {
    return {
      dimension: AiReasonDimension.CONSUMPTION,
      label: AI_RECOMMEND_REASON_LABEL[AiReasonDimension.CONSUMPTION],
      detail: `CLTC ${range}km 续航`,
      score: tierHigher(
        range,
        [
          { at: 600, score: 90 },
          { at: 500, score: 82 },
          { at: 400, score: 74 },
        ],
        66,
      ),
    };
  }

  const combinedRange = parameterNumber(car, ['combinedRange']);
  if (combinedRange !== undefined) {
    return {
      dimension: AiReasonDimension.CONSUMPTION,
      label: AI_RECOMMEND_REASON_LABEL[AiReasonDimension.CONSUMPTION],
      detail: `综合续航 ${combinedRange}km`,
      score: tierHigher(
        combinedRange,
        [
          { at: 1000, score: 90 },
          { at: 800, score: 82 },
          { at: 600, score: 74 },
        ],
        66,
      ),
    };
  }

  return undefined;
}

function spaceReason(car: CarDetail): AiRecommendReason | undefined {
  const wheelbase = parameterNumber(car, ['wheelbase']);
  const seats = parameterNumber(car, ['seats', 'seat']);

  const parts: string[] = [];
  if (wheelbase !== undefined) parts.push(`轴距 ${wheelbase}mm`);
  if (seats !== undefined) parts.push(`${seats} 座`);
  if (parts.length === 0) return undefined;

  const base =
    wheelbase === undefined
      ? 66
      : tierHigher(
          wheelbase,
          [
            { at: 2900, score: 90 },
            { at: 2800, score: 84 },
            { at: 2700, score: 76 },
          ],
          68,
        );
  const seatBonus = seats !== undefined && seats >= 6 ? 4 : 0;

  return {
    dimension: AiReasonDimension.SPACE,
    label: AI_RECOMMEND_REASON_LABEL[AiReasonDimension.SPACE],
    detail: parts.join(' · '),
    score: Math.min(100, base + seatBonus),
  };
}

/** 价格维度：只取价格字段，只要有价格就一定下发，所以它不会占位。 */
function priceReason(car: CarDetail, budget: BudgetWindow): AiRecommendReason {
  const priceRange =
    car.priceMinCents === car.priceMaxCents
      ? `${formatWan(car.priceMinCents)} 万`
      : `${formatWan(car.priceMinCents)}-${formatWan(car.priceMaxCents)} 万`;

  const { minCents, maxCents } = budget;
  let score = 72;
  let suffix = '';

  if (minCents !== undefined || maxCents !== undefined) {
    const insideMin = minCents === undefined || car.priceMinCents >= minCents;
    const insideMax = maxCents === undefined || car.priceMaxCents <= maxCents;
    if (insideMin && insideMax) {
      score = 92;
      suffix = ' · 在预算内';
    } else if (insideMax || insideMin) {
      score = 84;
      suffix = ' · 贴近预算';
    } else {
      score = 70;
    }
  }

  return {
    dimension: AiReasonDimension.PRICE,
    label: AI_RECOMMEND_REASON_LABEL[AiReasonDimension.PRICE],
    detail: `${priceRange}${suffix}`,
    score,
  };
}

/** 按固定顺序产出四维理由，缺失的维度直接不出现在数组里。 */
export function buildRecommendReasons(
  car: CarDetail,
  budget: BudgetWindow = {},
): AiRecommendReason[] {
  return [
    powerReason(car),
    consumptionReason(car),
    spaceReason(car),
    priceReason(car, budget),
  ].filter((reason): reason is AiRecommendReason => reason !== undefined);
}
