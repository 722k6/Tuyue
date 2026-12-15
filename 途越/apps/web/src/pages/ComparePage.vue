<script setup lang="ts">
import { COMPARE_MAX_SIZE, type CompareParameterGroupDto } from '@tuyue/contracts';
import { computed, onMounted, ref, watch } from 'vue';
import { useCompareStore } from '../features/compare/compare.store';

/**
 * 对比表（US-CMP-02）。
 *
 * 三条渲染规则来自验收要点：
 * 1. 多车参数取并集，任何一台车独有的参数都要成行，不能因为别的车没有就被吞掉；
 * 2. 缺失值显示占位符「—」并置灰，不能用 0 或空白冒充一个真实数值；
 * 3. 差异行整行高亮 + 可切换「只看差异」，四台车几十行参数时这比逐行扫更快。
 */
const store = useCompareStore();
const onlyDifferent = ref(false);

const columns = computed(() => store.matrix?.columns ?? []);
const groups = computed(() => store.matrix?.groups ?? []);

const visibleGroups = computed<CompareParameterGroupDto[]>(() => {
  if (!onlyDifferent.value) return groups.value;
  return groups.value
    .map((group) => ({ ...group, rows: group.rows.filter((row) => row.different) }))
    .filter((group) => group.rows.length > 0);
});

const summary = computed(() => {
  if (!store.matrix) return '';
  return `共 ${store.matrix.totalRows} 项参数，其中 ${store.matrix.differentRows} 项存在差异`;
});

onMounted(async () => {
  await store.load();
  if (store.canCompare) await store.loadMatrix();
});

// 移除一台车后车列变了，矩阵必须重新取，否则会拿旧列去算差异
watch(
  () => store.carIds.join('|'),
  async () => {
    if (store.canCompare) await store.loadMatrix();
  },
);

function valueOf(valuesByCarId: Record<string, string | null>, carId: string): string | null {
  return valuesByCarId[carId] ?? null;
}

function formatPrice(minCents: number, maxCents: number): string {
  const min = (minCents / 1_000_000).toFixed(2);
  const max = (maxCents / 1_000_000).toFixed(2);
  return min === max ? `${min} 万` : `${min}–${max} 万`;
}
</script>

<template>
  <section class="compare-page">
    <header class="compare-page__head">
      <div>
        <h1>车型对比</h1>
        <p class="compare-page__hint">
          最多同时对比 {{ COMPARE_MAX_SIZE }} 台车型。<span v-if="summary">{{ summary }}。</span>
        </p>
      </div>
      <div class="compare-page__tools">
        <label class="compare-page__switch">
          <input v-model="onlyDifferent" type="checkbox" data-testid="only-different" />
          只看差异
        </label>
        <button type="button" class="compare-page__ghost" @click="store.clear()">清空对比</button>
      </div>
    </header>

    <div v-if="store.count === 0" class="compare-empty">
      <p>还没有选择车型。</p>
      <RouterLink to="/cars">去车型列表挑几台</RouterLink>
    </div>

    <div v-else-if="store.count === 1" class="compare-empty">
      <p>再选 1 台就能开始对比了。</p>
      <RouterLink to="/cars">继续挑选车型</RouterLink>
    </div>

    <p v-else-if="store.matrixStatus === 'loading'" class="compare-empty">正在整理参数…</p>

    <div v-else-if="store.matrixStatus === 'error'" class="compare-empty">
      <p>参数加载失败，可能是 Mock API 未启动。</p>
      <button type="button" class="compare-page__ghost" @click="store.loadMatrix()">
        重新加载
      </button>
    </div>

    <div v-else-if="store.matrix" class="compare-table__scroll">
      <table class="compare-table">
        <thead>
          <tr>
            <th class="compare-table__param">参数</th>
            <th
              v-for="column in columns"
              :key="column.carId"
              class="compare-table__car"
              :data-car-id="column.carId"
            >
              <span class="compare-table__car-name">{{ column.name }}</span>
              <span class="compare-table__car-meta">{{ column.series }}</span>
              <span class="compare-table__car-price">
                {{ formatPrice(column.priceMinCents, column.priceMaxCents) }}
              </span>
              <button
                type="button"
                class="compare-table__remove"
                :aria-label="`移除 ${column.name}`"
                @click="store.remove(column.carId)"
              >
                移除
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          <template v-for="group in visibleGroups" :key="group.group">
            <tr class="compare-group" :data-group="group.group">
              <th :colspan="columns.length + 1">{{ group.label }}</th>
            </tr>
            <tr
              v-for="row in group.rows"
              :key="row.code"
              class="compare-row"
              :class="{ 'is-different': row.different }"
              :data-code="row.code"
              :data-different="row.different ? 'true' : 'false'"
            >
              <th class="compare-table__param">
                {{ row.label }}
                <small v-if="row.unit" class="compare-table__unit">{{ row.unit }}</small>
              </th>
              <td
                v-for="column in columns"
                :key="column.carId"
                class="compare-cell"
                :data-missing="valueOf(row.valuesByCarId, column.carId) === null ? 'true' : 'false'"
              >
                <template v-if="valueOf(row.valuesByCarId, column.carId) !== null">
                  {{ valueOf(row.valuesByCarId, column.carId) }}
                </template>
                <span v-else class="compare-cell--missing">—</span>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
      <p class="compare-table__legend">「—」表示该车型没有这项参数，不是 0，也不参与同值比较。</p>
    </div>
  </section>
</template>

<style scoped>
.compare-page__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
  flex-wrap: wrap;
  margin-bottom: var(--space-5);
}

.compare-page__head h1 {
  margin: 0 0 var(--space-2);
  font-size: clamp(var(--text-2xl), 3.4vw, var(--text-3xl));
}

.compare-page__hint {
  margin: 0;
  color: var(--color-ink-soft);
}

.compare-page__tools {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.compare-page__switch {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-ink-soft);
  cursor: pointer;
}

.compare-page__ghost {
  height: 38px;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-standard),
    background-color var(--duration-fast) var(--ease-standard);
}

.compare-page__ghost:hover {
  border-color: var(--color-ink);
}

.compare-empty {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-8) var(--space-5);
  border: 1px dashed var(--color-line);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  color: var(--color-ink-muted);
  text-align: center;
}

.compare-empty p {
  margin: 0;
  color: var(--color-ink-soft);
}

.compare-empty a {
  color: var(--color-accent-strong);
  font-weight: var(--weight-medium);
  text-decoration: underline;
  text-underline-offset: 4px;
}

/* 移动端横向滚动：四台车的参数表在 375px 宽度下必然放不下，宁愿横向滑动也不要压缩到读不清 */
.compare-table__scroll {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.compare-table {
  width: 100%;
  min-width: 560px;
  border-collapse: collapse;
  font-size: var(--text-sm);
}

.compare-table th,
.compare-table td {
  padding: var(--space-3) var(--space-4);
  text-align: left;
  border-bottom: 1px solid var(--color-line-soft);
  vertical-align: top;
}

.compare-table thead th {
  position: sticky;
  top: 0;
  z-index: 1;
  border-bottom: 1px solid var(--color-line);
  background: var(--color-surface-muted);
}

.compare-table__param {
  position: sticky;
  left: 0;
  z-index: 2;
  min-width: 140px;
  background: var(--color-surface);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--color-ink-soft);
}

.compare-table thead .compare-table__param {
  z-index: 3;
  background: var(--color-surface-muted);
}

.compare-table__unit {
  margin-left: var(--space-1);
  font-size: var(--text-2xs);
  font-weight: var(--weight-regular);
  color: var(--color-ink-muted);
}

.compare-table__car {
  min-width: 150px;
}

.compare-table__car-name {
  display: block;
  font-family: var(--font-display);
  font-size: var(--text-md);
  font-weight: var(--weight-bold);
  color: var(--color-ink);
}

.compare-table__car-meta {
  display: block;
  margin-top: 2px;
  font-size: var(--text-2xs);
  font-weight: var(--weight-regular);
  color: var(--color-ink-muted);
}

.compare-table__car-price {
  display: block;
  margin-top: var(--space-1);
  font-size: var(--text-sm);
  font-weight: var(--weight-bold);
  font-variant-numeric: tabular-nums;
  color: var(--color-accent-strong);
}

.compare-table__remove {
  margin-top: var(--space-2);
  padding: 3px var(--space-3);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-ink-muted);
  font-size: var(--text-xs);
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-standard),
    color var(--duration-fast) var(--ease-standard);
}

.compare-table__remove:hover {
  border-color: var(--color-accent-strong);
  color: var(--color-accent-strong);
}

.compare-group th {
  padding-top: var(--space-3);
  padding-bottom: var(--space-3);
  border-top: 1px solid var(--color-line-soft);
  border-bottom: 1px solid var(--color-line);
  background: var(--color-surface-muted);
  font-family: var(--font-display);
  font-size: var(--text-base);
  font-weight: var(--weight-bold);
  color: var(--color-ink);
}

.compare-row.is-different {
  background: color-mix(in srgb, var(--color-highlight) 26%, var(--color-surface));
}

.compare-row.is-different .compare-table__param {
  background: color-mix(in srgb, var(--color-highlight) 26%, var(--color-surface));
  box-shadow: inset 3px 0 0 var(--color-accent);
  font-weight: var(--weight-semibold);
  color: var(--color-ink);
}

.compare-cell {
  font-variant-numeric: tabular-nums;
}

.compare-cell--missing {
  color: var(--color-ink-muted);
}

.compare-cell[data-missing='true'] {
  background: color-mix(in srgb, var(--color-surface-muted) 55%, var(--color-surface));
}

.compare-table__legend {
  margin: var(--space-3) var(--space-4) var(--space-4);
  color: var(--color-ink-muted);
  font-size: var(--text-xs);
}
</style>
