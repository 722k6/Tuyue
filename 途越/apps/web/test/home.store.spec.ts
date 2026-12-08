import { EnergyType, PublishStatus, type CarSummary } from '@tuyue/contracts';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HOME_POPULAR_LIMIT, useHomeStore } from '../src/features/home/home.store';

function makeCar(
  index: number,
  popularityScore: number,
  publishStatus: PublishStatus = PublishStatus.PUBLISHED,
): CarSummary {
  return {
    id: `car-${index}`,
    name: `车型 ${index}`,
    series: '测试系列',
    energyType: EnergyType.GASOLINE,
    tagline: '用于首页热门车型测试',
    thumbnailUrl: '',
    priceMinCents: 10_000_000,
    priceMaxCents: 12_000_000,
    popularityScore,
    publishStatus,
  };
}

function stubCars(cars: CarSummary[]) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ success: true, data: cars, requestId: 'req-home' }),
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('首页 store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.unstubAllGlobals();
  });

  it('按热度取前 6 台，服务端顺序被打乱时本地仍按热度降序', async () => {
    stubCars([
      makeCar(1, 40),
      makeCar(2, 96),
      makeCar(3, 70),
      makeCar(4, 88),
      makeCar(5, 12),
      makeCar(6, 61),
      makeCar(7, 75),
      makeCar(8, 30),
    ]);
    const store = useHomeStore();

    await store.loadPopular();

    expect(store.status).toBe('ready');
    expect(store.popularCars).toHaveLength(HOME_POPULAR_LIMIT);
    expect(store.popularCars.map((car) => car.id)).toEqual([
      'car-2',
      'car-4',
      'car-7',
      'car-3',
      'car-6',
      'car-1',
    ]);
  });

  it('下架车型不进入热门列表，也不计入在售台数', async () => {
    stubCars([makeCar(1, 50), makeCar(2, 99, PublishStatus.OFFLINE), makeCar(3, 20)]);
    const store = useHomeStore();

    await store.loadPopular();

    expect(store.popularCars.map((car) => car.id)).toEqual(['car-1', 'car-3']);
    expect(store.publishedCount).toBe(2);
  });

  it('请求热门车型时显式按热度降序，避免首页出现默认排序', async () => {
    const fetchMock = stubCars([makeCar(1, 50)]);
    const store = useHomeStore();

    await store.loadPopular();

    const url = String(fetchMock.mock.calls[0]?.[0]);
    expect(url).toContain('/v1/cars');
    expect(url).toContain('sortBy=popularity');
    expect(url).toContain('sortDirection=desc');
  });

  it('Hero 主推取热度第一名，没有车型时为 null', async () => {
    stubCars([makeCar(1, 30), makeCar(2, 91)]);
    const store = useHomeStore();

    await store.loadPopular();
    expect(store.heroCar?.id).toBe('car-2');

    stubCars([]);
    await store.loadPopular();
    expect(store.heroCar).toBeNull();
  });

  it('接口失败时进入错误态并给出可重试的文案', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }),
    );
    const store = useHomeStore();

    await store.loadPopular();

    expect(store.status).toBe('error');
    expect(store.popularCars).toEqual([]);
    expect(store.publishedCount).toBe(0);
    expect(store.errorMessage).toContain('热门车型加载失败');
  });

  it('没有任何在售车型时是 ready + 空列表，不当作错误', async () => {
    stubCars([makeCar(1, 60, PublishStatus.DRAFT)]);

    const store = useHomeStore();
    await store.loadPopular();

    expect(store.status).toBe('ready');
    expect(store.popularCars).toEqual([]);
    expect(store.publishedCount).toBe(0);
  });
});
