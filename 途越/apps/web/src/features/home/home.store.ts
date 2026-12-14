import { CarCatalogSort, PublishStatus, SortDirection, type CarSummary } from '@tuyue/contracts';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { webApi } from '../../api';
import type { LoadStatus } from '../../shared/load-status';

/**
 * 首页热门车型条数。
 *
 * 桌面三列 × 两行的整数倍：首屏是 Hero，往下滑一屏正好看完 6 台，
 * 再多就该去车型列表页翻页了（US-UX-02）。
 */
export const HOME_POPULAR_LIMIT = 6;

/**
 * 首页数据状态（US-UX-02）。
 *
 * 首页只关心「热门车型」一件事：Hero 里的主推车、在售台数、热门卡片都从同一份
 * 结果派生，避免为同一批数据打三次接口。排序交给服务端的 `sortBy=popularity`，
 * 本地再排一次是防御性兜底——契约退化时首页顺序也不会变成随机序。
 */
export const useHomeStore = defineStore('home', () => {
  const popularCars = ref<CarSummary[]>([]);
  /** 全部在售台数（不是热门条数），Hero 的「在售 N 台」用它。 */
  const publishedCount = ref(0);
  const status = ref<LoadStatus>('idle');
  const errorMessage = ref('');

  /** Hero 主推：热度最高的一台。没有数据时返回 null，由 Hero 渲染占位视觉。 */
  const heroCar = computed(() => popularCars.value[0] ?? null);

  async function loadPopular(): Promise<void> {
    status.value = 'loading';
    errorMessage.value = '';
    try {
      const response = await webApi.cars({
        sortBy: CarCatalogSort.POPULARITY,
        sortDirection: SortDirection.DESC,
      });
      // 与列表页同一套兜底：服务端已过滤下架车型，契约退化时也不能把下架车放到首页。
      const published = response.data.filter(
        (car) => car.publishStatus === PublishStatus.PUBLISHED,
      );
      const sorted = [...published].sort(
        (a, b) => (b.popularityScore ?? 0) - (a.popularityScore ?? 0),
      );
      publishedCount.value = sorted.length;
      popularCars.value = sorted.slice(0, HOME_POPULAR_LIMIT);
      status.value = 'ready';
    } catch {
      popularCars.value = [];
      publishedCount.value = 0;
      status.value = 'error';
      errorMessage.value = '热门车型加载失败，请检查网络后重试。';
    }
  }

  return {
    popularCars,
    publishedCount,
    status,
    errorMessage,
    heroCar,
    loadPopular,
  };
});
