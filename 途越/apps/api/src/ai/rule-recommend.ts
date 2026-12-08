import {
  AI_RECOMMEND_LIMITS,
  BodyStyle,
  EnergyType,
  type AiRecommendItem,
  type AiRecommendRequest,
  type CarDetail,
} from '@tuyue/contracts';
import { toCarSummary } from '../car-repository.js';
import { buildRecommendReasons } from './recommend-reasons.js';

export interface RuleRecommendOutput {
  items: AiRecommendItem[];
  message: string;
}

type Want = 'space' | 'economy' | 'power' | 'range' | 'safety' | 'newEnergy';

interface RuleSignals {
  energy?: EnergyType;
  bodyStyle?: BodyStyle;
  wants: Set<Want>;
  budgetMinCents?: number;
  budgetMaxCents?: number;
}

const ENERGY_RULES: Array<{ energy: EnergyType; pattern: RegExp }> = [
  // 「新能源」同时覆盖纯电与混动，单独作为偏好信号，不在此处收窄。
  { energy: EnergyType.ELECTRIC, pattern: /纯电|电动|电车|\bEV\b/i },
  { energy: EnergyType.HYBRID, pattern: /混动|插混|油电|\bHEV\b|\bPHEV\b/i },
  { energy: EnergyType.GASOLINE, pattern: /燃油|汽油|油车/i },
];

const BODY_RULES: Array<{ bodyStyle: BodyStyle; pattern: RegExp }> = [
  { bodyStyle: BodyStyle.SUV, pattern: /\bSUV\b|越野/i },
  { bodyStyle: BodyStyle.MPV, pattern: /\bMPV\b|商务车|七座|7座/i },
  { bodyStyle: BodyStyle.SEDAN, pattern: /轿车|三厢/i },
];

const WANT_RULES: Array<{ want: Want; pattern: RegExp }> = [
  { want: 'space', pattern: /空间|家用|舒适|后排|轴距/ },
  { want: 'economy', pattern: /省油|油耗|省电|经济|省钱/ },
  { want: 'power', pattern: /动力|性能|加速|操控/ },
  { want: 'range', pattern: /续航|长途|充电/ },
  { want: 'safety', pattern: /安全|气囊|辅助驾驶|智驾/ },
  { want: 'newEnergy', pattern: /新能源/ },
];

/** 需求词命中车型文案时加分，让「省油」「家用」这类偏好能落到具体车型上。 */
const TEXT_TERMS = [
  '家用',
  '空间',
  '舒适',
  '省油',
  '油耗',
  '经济',
  '动力',
  '性能',
  '加速',
  '操控',
  '续航',
  '长途',
  '安全',
  '辅助驾驶',
  '智能',
  '越野',
  '商务',
  '七座',
  '纯电',
  '混动',
];

const ONE_WAN_CENTS = 1_000_000;

/** 从「15-20万」「20万以内」「预算15万」这类说法里提取预算，单位统一为分。 */
export function parseBudgetFromQuery(query: string): {
  budgetMinCents?: number;
  budgetMaxCents?: number;
} {
  const spacedRange = /(\d+(?:\.\d+)?)\s*万?\s*[-~到至]\s*(\d+(?:\.\d+)?)\s*万/.exec(query);
  if (spacedRange) {
    const first = Number(spacedRange[1]) * ONE_WAN_CENTS;
    const second = Number(spacedRange[2]) * ONE_WAN_CENTS;
    if (Number.isSafeInteger(first) && Number.isSafeInteger(second)) {
      return {
        budgetMinCents: Math.min(first, second),
        budgetMaxCents: Math.max(first, second),
      };
    }
  }

  const single = /(\d+(?:\.\d+)?)\s*万/.exec(query);
  if (single) {
    const cents = Number(single[1]) * ONE_WAN_CENTS;
    if (Number.isSafeInteger(cents)) return { budgetMaxCents: cents };
  }
  return {};
}

function parseSignals(request: AiRecommendRequest): RuleSignals {
  const query = request.query;
  const signals: RuleSignals = { wants: new Set() };

  const energy = ENERGY_RULES.find((rule) => rule.pattern.test(query))?.energy;
  if (energy) signals.energy = energy;
  const bodyStyle = BODY_RULES.find((rule) => rule.pattern.test(query))?.bodyStyle;
  if (bodyStyle) signals.bodyStyle = bodyStyle;
  for (const rule of WANT_RULES) {
    if (rule.pattern.test(query)) signals.wants.add(rule.want);
  }

  if (request.budgetMinCents !== undefined || request.budgetMaxCents !== undefined) {
    if (request.budgetMinCents !== undefined) signals.budgetMinCents = request.budgetMinCents;
    if (request.budgetMaxCents !== undefined) signals.budgetMaxCents = request.budgetMaxCents;
  } else {
    const parsed = parseBudgetFromQuery(query);
    if (parsed.budgetMinCents !== undefined) signals.budgetMinCents = parsed.budgetMinCents;
    if (parsed.budgetMaxCents !== undefined) signals.budgetMaxCents = parsed.budgetMaxCents;
  }
  return signals;
}

function corpusOf(car: CarDetail): string {
  return [
    car.name,
    car.series,
    car.tagline,
    car.description,
    ...(car.aliases ?? []),
    ...car.parameters.map((item) => `${item.label}${item.value}${item.unit ?? ''}`),
  ]
    .join(' ')
    .toLowerCase();
}

function parameterNumber(car: CarDetail, code: string): number | undefined {
  const parameter = car.parameters.find((item) => item.code === code);
  if (!parameter) return undefined;
  const value = Number.parseFloat(parameter.value.replace(/[^\d.]/g, ''));
  return Number.isFinite(value) ? value : undefined;
}

function readParameter(car: CarDetail, code: string): string {
  return car.parameters.find((item) => item.code === code)?.value ?? '';
}

function scoreCar(
  car: CarDetail,
  signals: RuleSignals,
  query: string,
  corpus: string,
): number | undefined {
  if (signals.energy && car.energyType !== signals.energy) return undefined;
  if (signals.bodyStyle && car.bodyStyle !== signals.bodyStyle) return undefined;

  const { budgetMinCents: min, budgetMaxCents: max } = signals;
  if (max !== undefined && car.priceMinCents > max) return undefined;
  if (min !== undefined && car.priceMaxCents < min) return undefined;

  let score = 40;
  if (signals.energy) score += 12;
  if (signals.bodyStyle) score += 10;
  if (min !== undefined || max !== undefined) {
    const insideMin = min === undefined || car.priceMinCents >= min;
    const insideMax = max === undefined || car.priceMaxCents <= max;
    score += insideMin && insideMax ? 10 : 5;
  }

  for (const term of TEXT_TERMS) {
    if (query.includes(term) && corpus.includes(term.toLowerCase())) score += 2;
  }
  score += Math.round((car.popularityScore ?? 0) / 10);

  if (signals.wants.has('space')) {
    const longWheelbase = (parameterNumber(car, 'wheelbase') ?? 0) >= 2800;
    const roomyBody = car.bodyStyle === BodyStyle.SUV || car.bodyStyle === BodyStyle.MPV;
    score += longWheelbase ? 6 : roomyBody ? 3 : 0;
  }
  if (signals.wants.has('economy')) {
    if (car.energyType === EnergyType.HYBRID || car.energyType === EnergyType.ELECTRIC) score += 6;
  }
  if (signals.wants.has('power')) {
    score += (parameterNumber(car, 'acceleration') ?? Number.POSITIVE_INFINITY) <= 7 ? 6 : 0;
  }
  if (signals.wants.has('range')) {
    score += (parameterNumber(car, 'range') ?? 0) >= 500 ? 6 : 0;
  }
  if (signals.wants.has('safety')) {
    if (/L2|辅助驾驶/.test(readParameter(car, 'adas'))) score += 6;
  }
  if (signals.wants.has('newEnergy')) {
    if (car.energyType !== EnergyType.GASOLINE) score += 4;
  }

  return Math.max(1, Math.min(100, score));
}

/**
 * 本地规则推荐：只从在售车型库中做约束过滤与加权排序，不生成车型库以外的内容。
 * 结构化预算优先于自然语言里的金额，避免「预算 20 万」与表单冲突时给出意外结果。
 */
export function recommendByRules(
  request: AiRecommendRequest,
  cars: readonly CarDetail[],
): RuleRecommendOutput {
  const query = request.query.trim();
  const signals = parseSignals(request);
  const hasConstraint =
    signals.energy !== undefined ||
    signals.bodyStyle !== undefined ||
    signals.budgetMinCents !== undefined ||
    signals.budgetMaxCents !== undefined ||
    signals.wants.size > 0;

  const scored = cars
    .map((car) => ({
      car,
      score: hasConstraint
        ? scoreCar(car, signals, query, corpusOf(car))
        : Math.round((car.popularityScore ?? 0) / 10) * 10,
    }))
    .filter((item): item is { car: CarDetail; score: number } => item.score !== undefined)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.car.popularityScore ?? 0) - (a.car.popularityScore ?? 0) ||
        a.car.priceMinCents - b.car.priceMinCents,
    )
    .slice(0, AI_RECOMMEND_LIMITS.topN);

  if (scored.length === 0) {
    return {
      items: [],
      message: '没有找到符合这些条件的在售车型，可以放宽预算或换个能源类型再试试。',
    };
  }

  return {
    items: scored.map((item) => ({
      car: toCarSummary(item.car),
      score: item.score,
      // US-AI-02：四维理由是「解释」，只取该车型已有参数，缺的维度前台占位。
      reasons: buildRecommendReasons(item.car, {
        ...(signals.budgetMinCents !== undefined ? { minCents: signals.budgetMinCents } : {}),
        ...(signals.budgetMaxCents !== undefined ? { maxCents: signals.budgetMaxCents } : {}),
      }),
    })),
    message: `已按你的需求筛选出 ${scored.length} 款在售车型，点击卡片查看详情。`,
  };
}
