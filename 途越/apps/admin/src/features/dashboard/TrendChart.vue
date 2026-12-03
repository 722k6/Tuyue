<script setup lang="ts">
import type { DashboardTrendPoint } from '@tuyue/contracts';
import { computed, ref } from 'vue';

/**
 * 访问趋势折线图（US-ADM-50）。
 *
 * 没有引图表库：后台只此一处需要折线，为它多引一个 echarts 会带来 300KB+ 体积和
 * 一套独立主题；这里用 SVG 画，颜色直接吃 `--color-*` 变量，跟着主题走。
 * 交互保留「悬停十字准线 + 当日 PV / UV」，因为趋势图除了看形状，第二件事就是读某一天。
 */
const props = defineProps<{ points: DashboardTrendPoint[] }>();

const WIDTH = 680;
const HEIGHT = 240;
const PAD = { top: 18, right: 18, bottom: 30, left: 52 };

const TOOLTIP_WIDTH = 128;
const TOOLTIP_HEIGHT = 62;

const innerWidth = WIDTH - PAD.left - PAD.right;
const innerHeight = HEIGHT - PAD.top - PAD.bottom;

const hoverIndex = ref<number | null>(null);

const maxValue = computed(() =>
  props.points.reduce((peak, point) => Math.max(peak, point.pv, point.uv), 0),
);

/** 纵轴取整到「好看的刻度」，否则会出现 1,873 这种既占位又难读的刻度值。 */
const niceMax = computed(() => {
  const raw = maxValue.value;
  if (raw <= 0) return 100;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = magnitude >= 1000 ? magnitude : magnitude / 2;
  return Math.ceil(raw / step) * step;
});

function xAt(index: number): number {
  const count = props.points.length;
  if (count <= 1) return PAD.left + innerWidth / 2;
  return PAD.left + (index / (count - 1)) * innerWidth;
}

function yAt(value: number): number {
  return PAD.top + innerHeight - (value / niceMax.value) * innerHeight;
}

function linePoints(key: 'pv' | 'uv'): string {
  return props.points.map((point, index) => `${xAt(index)},${yAt(point[key])}`).join(' ');
}

const areaPath = computed(() => {
  if (props.points.length === 0) return '';
  const baseline = PAD.top + innerHeight;
  const line = props.points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${xAt(index)} ${yAt(point.pv)}`)
    .join(' ');
  return `${line} L ${xAt(props.points.length - 1)} ${baseline} L ${xAt(0)} ${baseline} Z`;
});

const yTicks = computed(() =>
  [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(niceMax.value * ratio),
    y: PAD.top + innerHeight - ratio * innerHeight,
  })),
);

/** 只标首 / 中 / 尾三个日期：7 天全标会挤成一团，90 天更是没法看。 */
const xTicks = computed(() => {
  const count = props.points.length;
  if (count === 0) return [];
  const indexes = [...new Set([0, Math.floor((count - 1) / 2), count - 1])];
  return indexes.map((index) => ({
    x: xAt(index),
    label: props.points[index]!.date.slice(5).replace('-', '/'),
  }));
});

function formatTick(value: number): string {
  if (value >= 10_000) return `${Math.round(value / 1000)}k`;
  return value.toLocaleString('zh-CN');
}

/**
 * 把鼠标位置换算回第几个点。
 * SVG 被 CSS 拉伸过，clientX 与 viewBox 单位不成比例，必须先按 rect 宽度缩放，
 * 否则窄屏上准线会偏到隔壁日期。
 */
function onPointerMove(event: PointerEvent): void {
  const count = props.points.length;
  if (count === 0) return;

  const rect = (event.currentTarget as SVGSVGElement).getBoundingClientRect();
  if (rect.width === 0) return;
  const viewX = ((event.clientX - rect.left) / rect.width) * WIDTH;
  const ratio = (viewX - PAD.left) / innerWidth;
  const index = Math.round(ratio * (count - 1));
  hoverIndex.value = Math.min(count - 1, Math.max(0, index));
}

function clearHover(): void {
  hoverIndex.value = null;
}

const hoverPoint = computed(() =>
  hoverIndex.value === null ? null : (props.points[hoverIndex.value] ?? null),
);

const hoverX = computed(() => (hoverIndex.value === null ? 0 : xAt(hoverIndex.value)));

/** 气泡跟着准线走，但贴边时往内收，避免被容器裁掉一半。 */
const tooltipX = computed(() => {
  const half = TOOLTIP_WIDTH / 2;
  return Math.min(WIDTH - PAD.right - half, Math.max(PAD.left + half, hoverX.value));
});

function formatDateShort(date: string): string {
  return date.slice(5).replace('-', '/');
}
</script>

<template>
  <figure class="trend-chart">
    <figcaption class="trend-chart__legend">
      <span class="trend-chart__legend-item" data-series="pv">
        <i class="trend-chart__swatch" />浏览量 PV
      </span>
      <span class="trend-chart__legend-item" data-series="uv">
        <i class="trend-chart__swatch" />访客数 UV
      </span>
    </figcaption>

    <p v-if="points.length === 0" class="trend-chart__empty">所选区间暂无访问数据</p>

    <svg
      v-else
      class="trend-chart__svg"
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      role="img"
      aria-label="访问量趋势：按天的 PV 与 UV 折线图"
      @pointermove="onPointerMove"
      @pointerleave="clearHover"
    >
      <g class="trend-chart__grid">
        <line
          v-for="tick in yTicks"
          :key="`grid-${tick.value}`"
          :x1="PAD.left"
          :x2="WIDTH - PAD.right"
          :y1="tick.y"
          :y2="tick.y"
        />
      </g>

      <g class="trend-chart__axis">
        <text v-for="tick in yTicks" :key="`y-${tick.value}`" :x="PAD.left - 10" :y="tick.y + 4">
          {{ formatTick(tick.value) }}
        </text>
        <text
          v-for="tick in xTicks"
          :key="`x-${tick.x}`"
          :x="tick.x"
          :y="HEIGHT - 8"
          text-anchor="middle"
        >
          {{ tick.label }}
        </text>
      </g>

      <path class="trend-chart__area" :d="areaPath" />
      <polyline class="trend-chart__line trend-chart__line--pv" :points="linePoints('pv')" />
      <polyline class="trend-chart__line trend-chart__line--uv" :points="linePoints('uv')" />

      <!-- 90 天时 90 个圆点会把折线糊成一条毛毛虫，超过一个月就只留线 -->
      <g v-if="points.length <= 31" class="trend-chart__dots">
        <circle
          v-for="(point, index) in points"
          :key="`dot-${point.date}`"
          :cx="xAt(index)"
          :cy="yAt(point.pv)"
          r="3"
        />
      </g>

      <g v-if="hoverPoint && hoverIndex !== null" class="trend-chart__hover">
        <line
          class="trend-chart__crosshair"
          :x1="hoverX"
          :x2="hoverX"
          :y1="PAD.top"
          :y2="PAD.top + innerHeight"
        />
        <circle
          class="trend-chart__focus trend-chart__focus--uv"
          :cx="hoverX"
          :cy="yAt(hoverPoint.uv)"
          r="3.5"
        />
        <circle
          class="trend-chart__focus trend-chart__focus--pv"
          :cx="hoverX"
          :cy="yAt(hoverPoint.pv)"
          r="4"
        />
        <g class="trend-chart__tooltip">
          <rect
            :x="tooltipX - TOOLTIP_WIDTH / 2"
            :y="PAD.top + 2"
            :width="TOOLTIP_WIDTH"
            :height="TOOLTIP_HEIGHT"
            rx="8"
          />
          <text :x="tooltipX - TOOLTIP_WIDTH / 2 + 12" :y="PAD.top + 22" class="trend-chart__tooltip-date">
            {{ formatDateShort(hoverPoint.date) }}
          </text>
          <text :x="tooltipX - TOOLTIP_WIDTH / 2 + 12" :y="PAD.top + 40">
            <tspan class="trend-chart__tooltip-key">PV</tspan>
            <tspan class="trend-chart__tooltip-value" dx="6">
              {{ hoverPoint.pv.toLocaleString('zh-CN') }}
            </tspan>
          </text>
          <text :x="tooltipX - TOOLTIP_WIDTH / 2 + 12" :y="PAD.top + 56">
            <tspan class="trend-chart__tooltip-key">UV</tspan>
            <tspan class="trend-chart__tooltip-value" dx="6">
              {{ hoverPoint.uv.toLocaleString('zh-CN') }}
            </tspan>
          </text>
        </g>
      </g>
    </svg>
  </figure>
</template>

<style scoped>
.trend-chart {
  margin: 0;
  padding: var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.trend-chart__legend {
  display: flex;
  gap: var(--space-4);
  margin-bottom: var(--space-2);
  color: var(--color-ink-muted);
  font-size: 0.82rem;
}

.trend-chart__legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.trend-chart__swatch {
  width: 14px;
  height: 3px;
  border-radius: 2px;
  background: var(--color-brand);
}

.trend-chart__legend-item[data-series='uv'] .trend-chart__swatch {
  background: #59d3c4;
}

.trend-chart__svg {
  display: block;
  width: 100%;
  height: auto;
  /* 手机上纵向滑动仍然滚页面，只有横向拖动才被图表接住，避免读图时划不动页面 */
  touch-action: pan-y;
}

.trend-chart__grid line {
  stroke: var(--color-line-soft);
  stroke-width: 1;
}

.trend-chart__axis text {
  fill: var(--color-ink-muted);
  font-size: 11px;
}

.trend-chart__axis text:not([text-anchor]) {
  text-anchor: end;
}

.trend-chart__area {
  fill: rgb(36 87 167 / 10%);
}

.trend-chart__line {
  fill: none;
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.trend-chart__line--pv {
  stroke: var(--color-brand);
}

.trend-chart__line--uv {
  stroke: #59d3c4;
  stroke-dasharray: 4 3;
}

.trend-chart__dots circle {
  fill: var(--color-surface);
  stroke: var(--color-brand);
  stroke-width: 1.5;
}

.trend-chart__dots circle:hover {
  r: 5;
}

.trend-chart__crosshair {
  stroke: var(--color-brand);
  stroke-dasharray: 3 3;
  stroke-width: 1;
  opacity: 0.45;
}

.trend-chart__focus {
  fill: var(--color-surface);
  stroke-width: 2;
}

.trend-chart__focus--pv {
  stroke: var(--color-brand);
}

.trend-chart__focus--uv {
  stroke: #59d3c4;
}

.trend-chart__tooltip {
  pointer-events: none;
}

.trend-chart__tooltip rect {
  fill: #1f2937;
  opacity: 0.94;
}

.trend-chart__tooltip text {
  fill: rgb(255 255 255 / 92%);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.trend-chart__tooltip-date {
  fill: rgb(255 255 255 / 62%);
  font-size: 10px;
  letter-spacing: 0.04em;
}

.trend-chart__tooltip-key {
  fill: rgb(255 255 255 / 56%);
  font-size: 9.5px;
}

.trend-chart__tooltip-value {
  font-size: 11.5px;
  font-weight: 600;
}

.trend-chart__empty {
  margin: 0;
  padding: var(--space-5) 0;
  color: var(--color-ink-muted);
  text-align: center;
}
</style>
