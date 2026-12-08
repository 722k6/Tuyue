import {
  hasDealerCoordinate,
  type DealerDto,
  type DealerFilterOptions,
  type DealerQuery,
} from '@tuyue/contracts';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { LoadStatus } from '../../shared/load-status';
import { fetchDealerFilterOptions, fetchDealers } from './dealer.api';
import type { MapMarker } from './map';

/**
 * 一键导航统一走高德 URI API（免 Key、可不依赖地图 SDK 直接唤起）。
 * 经纬度为 GCJ-02（国内地图通用口径），coordinate=gaode 与之对齐。
 * 坐标先 toFixed 去掉浮点尾噪，保证链接稳定可测。
 */
export function buildNavigationUrl(dealer: {
  name: string;
  longitude: number;
  latitude: number;
}): string {
  const position = `${dealer.longitude.toFixed(6)},${dealer.latitude.toFixed(6)}`;
  const params = new URLSearchParams({
    to: position,
    name: dealer.name,
    mode: 'car',
    src: 'tuyue-web',
    coordinate: 'gaode',
    callnative: '1',
  });
  return `https://uri.amap.com/navigation?${params.toString()}`;
}

export const useDealerStore = defineStore('dealer', () => {
  const items = ref<DealerDto[]>([]);
  const filterOptions = ref<DealerFilterOptions>({ cities: [], brands: [] });
  const filters = ref<DealerQuery>({});
  const status = ref<LoadStatus>('idle');
  const selectedId = ref<string | null>(null);

  const total = computed(() => items.value.length);

  /**
   * 地图只认有坐标的门店；缺坐标的走地址文本降级。
   * 硬塞进地图会被画在 (0,0)——几内亚湾海面上，比不显示更容易误导访客。
   */
  const mappableItems = computed(() => items.value.filter((dealer) => hasDealerCoordinate(dealer)));
  const unmappedItems = computed(() =>
    items.value.filter((dealer) => !hasDealerCoordinate(dealer)),
  );

  const markers = computed<MapMarker[]>(() =>
    mappableItems.value.filter(hasDealerCoordinate).map((dealer) => ({
      id: dealer.id,
      name: dealer.name,
      longitude: dealer.longitude,
      latitude: dealer.latitude,
      navigationUrl: buildNavigationUrl(dealer),
    })),
  );

  const selected = computed(
    () => items.value.find((dealer) => dealer.id === selectedId.value) ?? null,
  );

  const hasFilters = computed(() => Boolean(filters.value.city || filters.value.brand));

  /**
   * 下拉候选项独立请求：筛选条失败不该把整页打成错误态，
   * 所以这里吞掉异常，退化成「全部城市 / 全部品牌」两个选项。
   */
  async function loadFilterOptions(): Promise<void> {
    try {
      filterOptions.value = await fetchDealerFilterOptions();
    } catch {
      filterOptions.value = { cities: [], brands: [] };
    }
  }

  async function load(query: DealerQuery = filters.value): Promise<void> {
    filters.value = { ...query };
    status.value = 'loading';
    try {
      const list = await fetchDealers(query);
      items.value = list;
      status.value = 'ready';
      // 换城市后原先选中的门店可能已不在结果里，优先落到第一家可定位门店
      const stillExists = list.some((dealer) => dealer.id === selectedId.value);
      if (!stillExists) {
        selectedId.value =
          (list.find((dealer) => hasDealerCoordinate(dealer)) ?? list[0])?.id ?? null;
      }
    } catch {
      items.value = [];
      selectedId.value = null;
      status.value = 'error';
    }
  }

  function select(id: string): void {
    selectedId.value = id;
  }

  return {
    items,
    filterOptions,
    filters,
    status,
    selectedId,
    total,
    mappableItems,
    unmappedItems,
    markers,
    selected,
    hasFilters,
    loadFilterOptions,
    load,
    select,
  };
});
