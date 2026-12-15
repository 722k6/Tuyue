<script setup lang="ts">
import { AppButton, AppCard, AppTag } from '@tuyue/ui';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router';
import { TrackEventName, track } from '../analytics/track';
import EmptyState from '../components/EmptyState.vue';
import DealerMapCaption from '../features/dealer/DealerMapCaption.vue';
import { buildNavigationUrl, useDealerStore } from '../features/dealer/dealer.store';
import {
  createMapProvider,
  type MapProvider,
  type MapProviderKind,
  type MapRenderState,
} from '../features/dealer/map';

/** 默认 mock 保证零配置可运行；配置 VITE_MAP_PROVIDER=tencent/amap 后接入合规真实地图。 */
const configuredProvider = import.meta.env.VITE_MAP_PROVIDER as MapProviderKind | undefined;
const mapKind: MapProviderKind =
  configuredProvider === 'tencent' || configuredProvider === 'amap' ? configuredProvider : 'mock';

/**
 * 前台经销商查找（US-DLR-01）。
 *
 * 三条验收要点都落在这个页面上，数据流只留一个出口：
 * 1. 城市 / 品牌筛选写进地址栏，刷新、分享、前进后退都还原同一份结果；
 * 2. 地图按经纬度打点，点击标记与门店卡片双向联动；
 * 3. 缺坐标的门店不上地图，降级成地址文本提示，电话统一走 `tel:` 一键拨号。
 */
const route = useRoute();
const router = useRouter();
const dealer = useDealerStore();

const mapContainer = ref<HTMLElement | null>(null);
/** 地图实际渲染状态：由 provider 在真实地图就绪或降级时回调，说明文案跟随它而不是配置。 */
const mapState = ref<MapRenderState>({ phase: 'loading' });
let provider: MapProvider | null = null;

const selectedCity = ref('');
const selectedBrand = ref('');

function queryValue(name: string): string {
  const value = route.query[name];
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

function syncFromUrl(): void {
  selectedCity.value = queryValue('city');
  selectedBrand.value = queryValue('brand');
}

function currentQuery(): LocationQueryRaw {
  const query: LocationQueryRaw = {};
  if (selectedCity.value) query.city = selectedCity.value;
  if (selectedBrand.value) query.brand = selectedBrand.value;
  return query;
}

function drawMap(): void {
  if (!provider || !mapContainer.value || dealer.status !== 'ready') return;
  provider.render(mapContainer.value, dealer.markers, {
    focusId: dealer.selectedId ?? undefined,
    onMarkerClick: (id) => dealer.select(id),
    onStateChange: (state) => {
      mapState.value = state;
    },
  });
}

async function reload(): Promise<void> {
  await dealer.load({
    ...(selectedCity.value ? { city: selectedCity.value } : {}),
    ...(selectedBrand.value ? { brand: selectedBrand.value } : {}),
  });
}

async function applyFilters(): Promise<void> {
  const target = router.resolve({ path: '/dealers', query: currentQuery() });
  if (target.fullPath === route.fullPath) await reload();
  else await router.push(target);
}

async function resetFilters(): Promise<void> {
  selectedCity.value = '';
  selectedBrand.value = '';
  if (route.fullPath === '/dealers') await reload();
  else await router.push('/dealers');
}

onMounted(async () => {
  await track(TrackEventName.PAGE_VIEW, { page: 'dealers' });
  provider = createMapProvider(mapKind);
  await dealer.loadFilterOptions();
  syncFromUrl();
  await reload();
  drawMap();
});

// 浏览器前进 / 后退只改地址栏，页面的 store 不会自动跟着变，这里补一次同步
watch(
  () => route.fullPath,
  async () => {
    syncFromUrl();
    await reload();
    drawMap();
  },
);

// flush: 'post' 保证地图按「已经排版完的容器尺寸」画点：占位地图的散开半径按像素算，
// 容器高度随筛选结果变化，读早了会按上一轮的高度布局。
watch(
  () => [dealer.status, dealer.markers, dealer.selectedId],
  () => drawMap(),
  { deep: false, flush: 'post' },
);

onBeforeUnmount(() => {
  provider?.destroy();
  provider = null;
});
</script>

<template>
  <section class="dealers-page">
    <header class="dealers-page__head">
      <h1>经销商</h1>
      <p class="dealers-page__lead">
        按城市或授权品牌查找附近门店，点击地图标记可与右侧卡片联动；电话可直接拨打。
      </p>
    </header>

    <form class="dealer-filters" aria-label="经销商筛选" @submit.prevent="applyFilters">
      <label>
        <span>城市</span>
        <select v-model="selectedCity" name="city" @change="applyFilters">
          <option value="">全部城市</option>
          <option v-for="city in dealer.filterOptions.cities" :key="city" :value="city">
            {{ city }}
          </option>
        </select>
      </label>
      <label>
        <span>授权品牌</span>
        <select v-model="selectedBrand" name="brand" @change="applyFilters">
          <option value="">全部品牌</option>
          <option v-for="brand in dealer.filterOptions.brands" :key="brand" :value="brand">
            {{ brand }}
          </option>
        </select>
      </label>
      <div class="filter-actions">
        <AppButton
          variant="secondary"
          size="lg"
          :disabled="!dealer.hasFilters"
          @click="resetFilters"
        >
          清空筛选
        </AppButton>
      </div>
    </form>

    <div
      v-if="dealer.status === 'loading'"
      class="dealer-skeleton"
      aria-busy="true"
      aria-live="polite"
    >
      <span class="sr-only">正在加载门店</span>
      <div class="dealer-skeleton__map" aria-hidden="true" />
      <ul class="dealer-list" aria-hidden="true">
        <li v-for="index in 4" :key="index" class="dealer-card dealer-skeleton__card">
          <span class="dealer-skeleton__line dealer-skeleton__line--title" />
          <span class="dealer-skeleton__line" />
          <span class="dealer-skeleton__line dealer-skeleton__line--short" />
        </li>
      </ul>
    </div>

    <EmptyState
      v-else-if="dealer.status === 'error'"
      tone="error"
      title="经销商加载失败"
      description="门店信息暂时取不到，请稍后重试。"
      action-label="重新加载"
      @action="reload"
    />

    <EmptyState
      v-else-if="dealer.status === 'ready' && dealer.total === 0"
      :title="dealer.hasFilters ? '没有匹配的门店' : '暂无授权门店'"
      :description="
        dealer.hasFilters
          ? '当前城市或品牌下暂无授权门店，试试放宽筛选条件。'
          : '门店信息正在整理中，稍后再来看看。'
      "
      :action-label="dealer.hasFilters ? '查看全部门店' : '刷新列表'"
      @action="dealer.hasFilters ? resetFilters() : reload()"
    />

    <div v-else-if="dealer.status === 'ready'" class="dealer-result">
      <p class="dealers-page__summary" data-testid="dealer-summary">
        共 {{ dealer.total }} 家门店<template v-if="dealer.unmappedItems.length">
          ，其中 {{ dealer.unmappedItems.length }} 家暂未提供地图坐标</template
        >
      </p>

      <div class="dealer-layout">
        <div class="dealer-map-panel">
          <div ref="mapContainer" class="dealer-layout__map" aria-label="经销商地图" />
          <DealerMapCaption
            :provider-kind="mapKind === 'mock' ? 'mock' : mapKind"
            :state="mapState"
            :marker-count="dealer.markers.length"
          />
          <p v-if="dealer.markers.length === 0" class="dealer-map-panel__hint">
            当前结果没有可定位的门店，请直接按下方地址前往。
          </p>
        </div>

        <ul class="dealer-list">
          <AppCard
            v-for="item in dealer.items"
            :key="item.id"
            class="dealer-card"
            tag="li"
            variant="outlined"
            padding="md"
            :data-dealer-id="item.id"
            :data-selected="item.id === dealer.selectedId"
            :data-has-coordinate="item.longitude !== null && item.latitude !== null"
            tabindex="0"
            @click="dealer.select(item.id)"
            @keydown.enter.self="dealer.select(item.id)"
            @keydown.space.self.prevent="dealer.select(item.id)"
          >
            <div class="dealer-card__head">
              <h2>{{ item.name }}</h2>
              <AppTag class="dealer-card__city" tone="brand" variant="soft" size="sm">
                {{ item.city }}
              </AppTag>
            </div>
            <AppTag class="dealer-card__brand" tone="neutral" variant="outline">
              {{ item.brand }}
            </AppTag>
            <p class="dealer-card__address">{{ item.address }}</p>
            <p class="dealer-card__meta">
              <a class="dealer-card__phone" :href="`tel:${item.phone}`">{{ item.phone }}</a>
              · {{ item.businessHours }}
            </p>
            <p
              v-if="item.longitude === null || item.latitude === null"
              class="dealer-card__fallback"
            >
              该门店暂未提供地图坐标，请按地址前往
            </p>
            <a
              v-else
              class="dealer-card__nav"
              :href="
                buildNavigationUrl({
                  name: item.name,
                  longitude: item.longitude ?? 0,
                  latitude: item.latitude ?? 0,
                })
              "
              target="_blank"
              rel="noopener noreferrer"
              :aria-label="`导航前往${item.name}`"
              @click.stop
            >
              一键导航 ↗
            </a>
          </AppCard>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.dealers-page {
  display: grid;
  gap: var(--space-5);
}

.dealers-page__head {
  max-width: 64ch;
}

.dealers-page__head h1 {
  margin-bottom: var(--space-2);
  font-size: clamp(var(--text-2xl), 3.4vw, var(--text-3xl));
}

.dealers-page__lead {
  margin: 0;
  color: var(--color-ink-soft);
  font-size: var(--text-md);
}

.dealers-page__summary {
  margin: 0 0 var(--space-4);
  color: var(--color-ink-muted);
  font-size: var(--text-sm);
}

.dealer-filters {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr)) auto;
  gap: var(--space-4) var(--space-5);
  margin: 0;
  padding: var(--space-6);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.dealer-filters label {
  display: grid;
  gap: var(--space-2);
  color: var(--color-ink-soft);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
}

.dealer-filters select {
  width: 100%;
  min-height: 44px;
  padding: 0 var(--space-3);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-ink);
  font-size: var(--text-base);
  transition:
    border-color var(--duration-fast) var(--ease-standard),
    box-shadow var(--duration-fast) var(--ease-standard);
}

.dealer-filters select:hover {
  border-color: var(--color-neutral-400);
}

.dealer-filters select:focus {
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px var(--color-accent-100);
  outline: none;
}

.filter-actions {
  display: flex;
  align-items: end;
  gap: var(--space-2);
}

.dealer-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: var(--space-5);
  align-items: stretch;
}

/*
 * 地图与门店列表等高：门店多时左栏不会在底部留一大片空白（这是最常见的状态），
 * 门店少时由 min-height 兜底，地图不会被压成一条窄带。
 */
.dealer-map-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
}

.dealer-layout__map {
  position: relative;
  flex: 1 1 auto;
  min-height: 360px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-xl);
  background: var(--color-surface-muted);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.dealer-map-panel__hint {
  margin: 0;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-ink-soft);
  font-size: var(--text-sm);
}

/*
 * MockMapProvider 直接往容器里插 DOM，scoped 样式够不到，所以用 :deep()。
 * 示意底图用「针式打印点阵」铺满，不再用双轴网格渐变。
 * 这些样式只负责「把投影出来的标记画成地图上的点」，换成真实地图 SDK 后整段可以删掉。
 */
.dealer-layout__map :deep(.mock-map) {
  position: absolute;
  inset: 0;
  background-color: var(--color-surface-muted);
  background-image: radial-gradient(circle, var(--color-neutral-300) 1px, transparent 1.5px);
  background-size: 24px 24px;
}

.dealer-layout__map :deep(.mock-map__marker) {
  position: absolute;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  transform: translate(-50%, -50%);
  cursor: pointer;
}

.dealer-layout__map :deep(.mock-map__dot) {
  width: 12px;
  height: 12px;
  border: 2px solid var(--color-surface);
  border-radius: 50%;
  background: var(--color-ink);
  box-shadow: 0 0 0 1px var(--color-ink);
  transition:
    transform var(--duration-fast) var(--ease-standard),
    background-color var(--duration-fast) var(--ease-standard);
}

.dealer-layout__map :deep(.mock-map__marker:hover .mock-map__dot),
.dealer-layout__map :deep(.mock-map__marker:focus-visible .mock-map__dot),
.dealer-layout__map :deep(.mock-map__marker[data-focused='true'] .mock-map__dot) {
  background: var(--color-accent);
  box-shadow: 0 0 0 1px var(--color-accent-strong);
  transform: scale(1.4);
}

.dealer-layout__map :deep(.mock-map__marker:focus-visible) {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
  border-radius: 50%;
}

/* 标签默认不占视觉，聚焦或悬停时浮出，避免 8 个门店名在图上互相打架 */
.dealer-layout__map :deep(.mock-map__label) {
  position: absolute;
  bottom: calc(100% - 4px);
  left: 50%;
  z-index: 2;
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-xs);
  background: var(--color-ink);
  color: var(--color-ink-inverse);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  line-height: 1.5;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transform: translate(-50%, 4px);
  transition:
    opacity var(--duration-fast) var(--ease-standard),
    transform var(--duration-fast) var(--ease-standard);
}

.dealer-layout__map :deep(.mock-map__marker[data-side='left'] .mock-map__label) {
  top: 50%;
  right: calc(100% - 8px);
  bottom: auto;
  left: auto;
  transform: translate(4px, -50%);
}

.dealer-layout__map :deep(.mock-map__marker:hover .mock-map__label),
.dealer-layout__map :deep(.mock-map__marker:focus-visible .mock-map__label),
.dealer-layout__map :deep(.mock-map__marker[data-focused='true'] .mock-map__label) {
  opacity: 1;
  transform: translate(-50%, 0);
}

.dealer-layout__map :deep(.mock-map__marker[data-side='left']:hover .mock-map__label),
.dealer-layout__map :deep(.mock-map__marker[data-side='left']:focus-visible .mock-map__label),
.dealer-layout__map
  :deep(.mock-map__marker[data-side='left'][data-focused='true'] .mock-map__label) {
  transform: translate(0, -50%);
}

/* 坐标仍留在 DOM 里（供用例与需求核对），视觉上不占位 */
.dealer-layout__map :deep(.mock-map__coord) {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  white-space: nowrap;
  clip-path: inset(50%);
}

.dealer-skeleton {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: var(--space-5);
  align-items: stretch;
}

.dealer-skeleton__map {
  min-height: 360px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-xl);
  background: var(--color-neutral-100);
  animation: dealer-pulse 1.4s ease-in-out infinite;
}

.dealer-list .dealer-skeleton__card {
  cursor: default;
  padding: var(--space-5);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  animation: dealer-pulse 1.4s ease-in-out infinite;
}

.dealer-skeleton__line {
  display: block;
  height: 10px;
  margin-top: var(--space-3);
  border-radius: var(--radius-pill);
  background: var(--color-neutral-100);
}

.dealer-skeleton__line:first-child {
  margin-top: 0;
}

.dealer-skeleton__line--title {
  width: 52%;
  height: 16px;
}

.dealer-skeleton__line--short {
  width: 34%;
}

@keyframes dealer-pulse {
  0%,
  100% {
    opacity: 0.6;
  }

  50% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dealer-skeleton__map,
  .dealer-skeleton__card {
    animation: none;
  }
}

.dealer-list {
  display: grid;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.dealer-card {
  cursor: pointer;
}

.dealer-list .dealer-card[data-dealer-id]:hover {
  border-color: var(--color-neutral-300);
}

.dealer-list .dealer-card[data-selected='true'] {
  border-color: var(--color-accent);
  background: color-mix(in srgb, var(--color-accent-100) 38%, var(--color-surface));
  box-shadow: var(--shadow-md);
}

.dealer-card__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
}

.dealer-card h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
}

.dealer-card__city {
  flex-shrink: 0;
}

.dealer-card__brand {
  align-self: flex-start;
  margin: 0;
}

.dealer-card p {
  margin: 0;
  color: var(--color-ink-soft);
}

.dealer-card__meta {
  color: var(--color-ink-muted);
  font-size: var(--text-sm);
}

.dealer-card__phone {
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
  color: var(--color-ink);
  font-weight: var(--weight-semibold);
  text-decoration: none;
}

.dealer-card__phone:hover {
  color: var(--color-accent-strong);
  text-decoration: underline;
}

.dealer-card__fallback {
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-xs);
  background: var(--color-surface-sunken);
  color: var(--color-ink-soft);
  font-size: var(--text-xs);
}

.dealer-card__nav {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  min-height: 38px;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-pill);
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  text-decoration: none;
  transition:
    background-color var(--duration-fast) var(--ease-standard),
    border-color var(--duration-fast) var(--ease-standard),
    color var(--duration-fast) var(--ease-standard);
}

.dealer-card__nav:hover {
  border-color: var(--color-ink);
  background: var(--color-ink);
  color: var(--color-ink-inverse);
}

/* 真实地图容器需固定尺寸，否则 SDK 在 flex 布局下算不出高度 */
.dealer-layout__map :deep(.tencent-map),
.dealer-layout__map :deep(.amap-map) {
  position: absolute;
  inset: 0;
}

.dealer-layout__map :deep(.tencent-map__a11y-marker),
.dealer-layout__map :deep(.amap-map__a11y-marker) {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (max-width: 960px) {
  .dealer-layout,
  .dealer-skeleton {
    grid-template-columns: minmax(0, 1fr);
  }

  /* 单列后不再并排，地图回到固定高度，别把门店列表挤出首屏 */
  .dealer-layout__map,
  .dealer-skeleton__map {
    flex: none;
    height: clamp(260px, 38vh, 340px);
    min-height: 0;
  }
}

@media (max-width: 760px) {
  .dealer-filters {
    grid-template-columns: minmax(0, 1fr);
    padding: var(--space-4);
  }

  .filter-actions {
    align-items: stretch;
  }

  .filter-actions .app-button {
    width: 100%;
  }

  /* 手机上地图只是辅助信息，压到 240px，别让它在门店列表前占掉半屏 */
  .dealer-layout__map,
  .dealer-skeleton__map {
    height: 240px;
  }
}
</style>
