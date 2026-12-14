<script setup lang="ts">
import { DASHBOARD_RANGE_LABEL, DashboardRange } from '@tuyue/contracts';
import { onMounted } from 'vue';
import { getAdminRole } from '../features/admin-session';
import TrendChart from '../features/dashboard/TrendChart.vue';
import { useDashboardStore } from '../features/dashboard/dashboard.store';
import { buildQuickActions } from '../features/dashboard/quick-actions';
import { useAdminHealthStore } from '../stores/health';

/**
 * 数据看板（US-ADM-50）。
 *
 * 区间切换是整页唯一的状态源：改区间只重发一次 `/v1/analytics/dashboard?range=`，
 * KPI、趋势图、热门车型榜都跟着同一份响应刷新，避免三块各拉一次接口后口径不一致。
 */
const health = useAdminHealthStore();
const dashboard = useDashboardStore();
const quickActions = buildQuickActions(getAdminRole());

const rangeOptions = Object.values(DashboardRange).map((value) => ({
  value,
  label: DASHBOARD_RANGE_LABEL[value],
}));

onMounted(() => {
  void health.check();
  void dashboard.load();
});

function changeRange(next: string | number | boolean | undefined): void {
  if (typeof next !== 'string' || next === dashboard.range) return;
  void dashboard.load(next as DashboardRange);
}

function formatNumber(value: number): string {
  return value.toLocaleString('zh-CN');
}

/** 环比方向：只影响箭头与配色，数值本身照实显示，涨跌都不改口径。 */
function deltaDirection(percent: number | null): 'up' | 'down' | 'flat' | 'unknown' {
  if (percent === null) return 'unknown';
  if (percent > 0) return 'up';
  if (percent < 0) return 'down';
  return 'flat';
}

function deltaText(percent: number | null): string {
  const direction = deltaDirection(percent);
  if (direction === 'unknown') return '—';
  if (direction === 'flat') return '持平';
  return `${direction === 'up' ? '↑' : '↓'} ${Math.abs(percent!).toFixed(1)}%`;
}

function deltaTitle(percent: number | null): string {
  if (percent === null) return '缺少上一周期数据，无法计算环比';
  const scope = dashboard.comparisonLabel ? `较 ${dashboard.comparisonLabel}` : '较上一周期';
  if (percent === 0) return `${scope} 持平`;
  return `${scope} ${percent > 0 ? '增长' : '下降'} ${Math.abs(percent).toFixed(1)}%`;
}
</script>

<template>
  <section class="dashboard-page">
    <header class="dashboard-page__head">
      <div>
        <h1>数据看板</h1>
        <p class="dashboard-page__period">
          <span>统计区间 {{ dashboard.periodLabel || '—' }}</span>
          <template v-if="dashboard.periodDays"> · 共 {{ dashboard.periodDays }} 天</template>
          <template v-if="dashboard.comparisonLabel">
            · 环比对照 {{ dashboard.comparisonLabel }}
          </template>
        </p>
      </div>
      <el-radio-group
        class="dashboard-page__range"
        :model-value="dashboard.range"
        size="small"
        aria-label="统计区间"
        @change="changeRange"
      >
        <el-radio-button v-for="option in rangeOptions" :key="option.value" :value="option.value">
          {{ option.label }}
        </el-radio-button>
      </el-radio-group>
    </header>

    <section class="workbench">
      <h2>快捷入口</h2>
      <div class="workbench__grid">
        <RouterLink
          v-for="action in quickActions"
          :key="action.to"
          :to="action.to"
          class="workbench__card"
        >
          <span class="workbench__label">{{ action.label }}</span>
          <span class="workbench__desc">{{ action.description }}</span>
        </RouterLink>
      </div>
    </section>

    <!-- 正常时不出提示条：业务页面上常驻一条「接口正常」的绿条，只会占掉首屏最贵的位置 -->
    <el-alert
      v-if="health.status === 'error'"
      class="dashboard-page__alert"
      title="接口连接异常，看板数据可能不是最新的"
      type="warning"
      :closable="false"
      show-icon
    />

    <p v-if="dashboard.status === 'loading'" class="dashboard-page__status">正在统计…</p>

    <el-empty v-else-if="dashboard.status === 'error'" description="看板数据加载失败">
      <el-button type="primary" @click="dashboard.load()">重新加载</el-button>
    </el-empty>

    <template v-else-if="dashboard.status === 'ready'">
      <div class="kpi-grid">
        <div v-for="kpi in dashboard.kpis" :key="kpi.key" class="kpi-card">
          <div class="kpi-card__head">
            <p class="kpi-card__label">{{ kpi.label }}</p>
            <span
              class="kpi-card__delta"
              :data-delta="deltaDirection(kpi.deltaPercent)"
              :title="deltaTitle(kpi.deltaPercent)"
            >
              {{ deltaText(kpi.deltaPercent) }}
            </span>
          </div>
          <p class="kpi-card__value">{{ formatNumber(kpi.value) }}</p>
          <p v-if="kpi.key === 'totalVisits'" class="kpi-card__sub">
            UV {{ formatNumber(dashboard.traffic.uv) }} · 人均
            {{ dashboard.visitsPerVisitor.toFixed(1) }} 次访问
          </p>
          <p v-else-if="kpi.shareOfVisits !== null" class="kpi-card__sub">
            占访问量 {{ kpi.shareOfVisits.toFixed(1) }}%
          </p>
        </div>
      </div>

      <section class="dashboard-section">
        <div class="dashboard-section__head">
          <h2>访问趋势</h2>
          <p class="dashboard-section__hint">
            按天统计，PV 为浏览量、UV 为去重访客；鼠标移到图上可看单日数值。
          </p>
        </div>
        <TrendChart :points="dashboard.trend" />
      </section>

      <section class="dashboard-section">
        <div class="dashboard-section__head">
          <h2>热门车型 Top10</h2>
          <p class="dashboard-section__hint">
            按所选区间内车型详情页的浏览量排序，最多 10 款。
          </p>
        </div>
        <ul v-if="dashboard.popularCars.length" class="popular-list">
          <li v-for="(car, index) in dashboard.popularCars" :key="car.carId">
            <span class="popular-list__rank">{{ index + 1 }}</span>
            <span class="popular-list__name" :title="car.name">{{ car.name }}</span>
            <span class="popular-list__track">
              <span class="popular-list__bar" :style="{ width: `${car.sharePercent}%` }" />
            </span>
            <span class="popular-list__views">{{ formatNumber(car.views) }} 次浏览</span>
          </li>
        </ul>
        <p v-else class="popular-list__empty">所选区间暂无车型浏览数据。</p>
      </section>
    </template>
  </section>
</template>

<style scoped>
.dashboard-page__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.dashboard-page__period {
  margin: 0 0 var(--space-4);
  color: var(--color-ink-muted);
  font-size: 0.86rem;
}

.workbench {
  margin-top: var(--space-4);
}

.workbench h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-md);
}

.workbench__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: var(--space-3);
}

.workbench__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  transition:
    box-shadow var(--duration-fast) var(--ease-standard),
    border-color var(--duration-fast) var(--ease-standard);
}

.workbench__card:hover {
  border-color: var(--color-brand-line);
  box-shadow: var(--shadow-md);
}

.workbench__label {
  color: var(--color-ink);
  font-size: var(--text-base);
  font-weight: var(--weight-semibold);
}

.workbench__desc {
  color: var(--color-ink-muted);
  font-size: var(--text-sm);
}

.dashboard-page__alert {
  margin-bottom: var(--space-4);
}

.dashboard-page__status {
  color: var(--color-ink-muted);
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: var(--space-3);
  margin: var(--space-4) 0 var(--space-5);
}

.kpi-card {
  padding: var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.kpi-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.kpi-card__label {
  margin: 0;
  color: var(--color-ink-muted);
  font-size: 0.82rem;
}

/*
 * 环比只用箭头表达方向，颜色保持中性。
 * 访问量上涨是好事、跳出率上涨是坏事，同一套红绿会让读者误读，不如不给色。
 */
.kpi-card__delta {
  flex-shrink: 0;
  padding: 1px 7px;
  border-radius: var(--radius-pill, 999px);
  background: var(--color-line-soft);
  color: var(--color-ink-muted);
  font-size: 0.72rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  cursor: help;
}

.kpi-card__delta[data-delta='up'] {
  background: rgb(36 87 167 / 8%);
  color: var(--color-brand);
}

.kpi-card__value {
  margin: 6px 0 0;
  color: var(--color-ink);
  font-size: 1.6rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.kpi-card__sub {
  margin: 4px 0 0;
  color: var(--color-ink-muted);
  font-size: 0.76rem;
  font-variant-numeric: tabular-nums;
}

.dashboard-section {
  margin-top: var(--space-5);
}

.dashboard-section__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2) var(--space-3);
  margin-bottom: var(--space-3);
}

.dashboard-section__head h2 {
  margin: 0;
  font-size: 1rem;
}

.dashboard-section__hint {
  margin: 0;
  color: var(--color-ink-muted);
  font-size: 0.8rem;
}

.popular-list {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  list-style: none;
}

.popular-list li {
  display: grid;
  grid-template-columns: 22px minmax(88px, 140px) minmax(0, 1fr) 96px;
  align-items: center;
  gap: var(--space-3);
  font-size: 0.88rem;
}

.popular-list__rank {
  color: var(--color-ink-muted);
  font-variant-numeric: tabular-nums;
  text-align: center;
}

.popular-list__name {
  overflow: hidden;
  color: var(--color-ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.popular-list__track {
  height: 10px;
  border-radius: 999px;
  background: var(--color-line-soft);
  overflow: hidden;
}

.popular-list__bar {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--color-brand), var(--color-accent));
}

.popular-list__views {
  color: var(--color-ink-muted);
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.popular-list__empty {
  margin: 0;
  padding: var(--space-5);
  border: 1px dashed var(--color-line);
  border-radius: var(--radius-md);
  color: var(--color-ink-muted);
  text-align: center;
}

@media (max-width: 720px) {
  .popular-list li {
    grid-template-columns: 20px minmax(0, 1fr) 84px;
    row-gap: 4px;
  }

  .popular-list__track {
    grid-column: 1 / -1;
  }
}
</style>
