// @vitest-environment jsdom
import type { DealerDto } from '@tuyue/contracts';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildNavigationUrl, useDealerStore } from '../src/features/dealer/dealer.store';
import { AmapMapProvider, createMapProvider, TencentMapProvider } from '../src/features/dealer/map';

const dealers: DealerDto[] = [
  {
    id: 'dealer-sh-001',
    name: '途越上海体验中心',
    city: '上海',
    brand: '途越',
    address: '上海市示例路 100 号',
    longitude: 121.4737,
    latitude: 31.2304,
    phone: '400-000-0001',
    businessHours: '09:00-18:00',
  },
  {
    id: 'dealer-bj-001',
    name: '途越北京体验中心',
    city: '北京',
    brand: '途越',
    address: '北京市示例路 200 号',
    longitude: 116.4074,
    latitude: 39.9042,
    phone: '400-000-0002',
    businessHours: '09:00-18:00',
  },
  {
    id: 'dealer-bj-002',
    name: '途越北京朝阳授权店',
    city: '北京',
    brand: '途越·新能源',
    address: '北京市朝阳区示例街 66 号',
    longitude: null,
    latitude: null,
    phone: '400-000-0012',
    businessHours: '10:00-19:00',
  },
];

function stubFetch(payload: unknown, options: { ok?: boolean } = {}): ReturnType<typeof vi.fn> {
  const mock = vi.fn().mockResolvedValue({
    ok: options.ok ?? true,
    json: async () => ({ success: true, data: payload, requestId: 'req-dealer' }),
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

describe('dealer store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.unstubAllGlobals();
  });

  it('builds map markers from dealers and preselects the first one', async () => {
    stubFetch(dealers);

    const store = useDealerStore();
    await store.load();

    expect(store.status).toBe('ready');
    expect(store.selectedId).toBe('dealer-sh-001');
    expect(store.markers).toMatchObject([
      { id: 'dealer-sh-001', name: '途越上海体验中心', longitude: 121.4737, latitude: 31.2304 },
      { id: 'dealer-bj-001', name: '途越北京体验中心', longitude: 116.4074, latitude: 39.9042 },
    ]);
    expect(store.markers[0]?.navigationUrl).toContain('uri.amap.com/navigation?');
    expect(store.selected?.phone).toBe('400-000-0001');
  });

  it('switches the selected dealer', async () => {
    stubFetch(dealers);

    const store = useDealerStore();
    await store.load();
    store.select('dealer-bj-001');

    expect(store.selected?.name).toBe('途越北京体验中心');
  });

  it('keeps dealers without coordinates out of the map and flags them for the address fallback', async () => {
    stubFetch(dealers);

    const store = useDealerStore();
    await store.load();

    expect(store.total).toBe(3);
    expect(store.markers.map((marker) => marker.id)).toEqual(['dealer-sh-001', 'dealer-bj-001']);
    // 缺坐标的门店不能把 0,0 打到地图上，必须走地址文本降级
    expect(store.unmappedItems.map((dealer) => dealer.id)).toEqual(['dealer-bj-002']);
  });

  it('sends the selected city / brand to the API instead of filtering locally', async () => {
    const fetchMock = stubFetch([dealers[0]!]);

    const store = useDealerStore();
    await store.load({ city: '上海', brand: '途越' });

    expect(fetchMock.mock.calls[0]?.[0]).toContain('city=%E4%B8%8A%E6%B5%B7');
    expect(fetchMock.mock.calls[0]?.[0]).toContain('brand=%E9%80%94%E8%B6%8A');
    expect(store.hasFilters).toBe(true);
    expect(store.total).toBe(1);
  });

  it('loads filter options and degrades to empty options when that request fails', async () => {
    stubFetch({ cities: ['上海', '北京'], brands: ['途越', '途越·新能源'] });

    const store = useDealerStore();
    await store.loadFilterOptions();
    expect(store.filterOptions.cities).toEqual(['上海', '北京']);

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    await store.loadFilterOptions();
    expect(store.filterOptions).toEqual({ cities: [], brands: [] });
  });

  it('clears the list and reports an error status when the request fails', async () => {
    stubFetch(dealers);
    const store = useDealerStore();
    await store.load();

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    await store.load({ city: '广州' });

    expect(store.status).toBe('error');
    expect(store.total).toBe(0);
    expect(store.selectedId).toBeNull();
  });
});

describe('map provider', () => {
  it('renders markers with the mock provider and forwards clicks', () => {
    const container = document.createElement('div');
    const provider = createMapProvider();
    const clicked: string[] = [];

    provider.render(
      container,
      [{ id: 'dealer-sh-001', name: '途越上海体验中心', longitude: 121.4737, latitude: 31.2304 }],
      { focusId: 'dealer-sh-001', onMarkerClick: (id) => clicked.push(id) },
    );

    const marker = container.querySelector<HTMLButtonElement>('[data-marker-id="dealer-sh-001"]');
    expect(marker).toBeInstanceOf(HTMLButtonElement);
    expect(marker?.dataset.focused).toBe('true');

    marker?.click();
    expect(clicked).toEqual(['dealer-sh-001']);
  });

  it('removes its DOM on destroy so provider switches leave no leftovers', () => {
    const container = document.createElement('div');
    const provider = createMapProvider();

    provider.render(container, []);
    expect(container.querySelector('.mock-map')).not.toBeNull();

    provider.destroy();
    expect(container.querySelector('.mock-map')).toBeNull();
  });

  it('refuses providers that are not implemented yet', () => {
    expect(() => createMapProvider('baidu')).toThrow(/尚未接入/);
  });

  it('creates the compliant Amap map provider and degrades to mock without config', () => {
    vi.stubEnv('VITE_MAP_PROVIDER', '');
    const provider = createMapProvider('amap');
    expect(provider).toBeInstanceOf(AmapMapProvider);
    expect(provider.providerName).toBe('amap');

    const container = document.createElement('div');
    provider.render(container, [
      { id: 'dealer-sh-001', name: '途越上海体验中心', longitude: 121.4737, latitude: 31.2304 },
    ]);
    expect(container.querySelector('.mock-map__marker')).not.toBeNull();
    provider.destroy();
    expect(container.querySelector('.mock-map')).toBeNull();
    vi.unstubAllEnvs();
  });

  it('creates the compliant Tencent map provider and degrades to mock without a config', () => {
    const provider = createMapProvider('tencent');
    expect(provider).toBeInstanceOf(TencentMapProvider);
    expect(provider.providerName).toBe('tencent');

    // jsdom 未配置 VITE_MAP_PROVIDER=tencent：按设计降级，仍产出既有 DOM 契约
    const container = document.createElement('div');
    provider.render(container, [
      { id: 'dealer-sh-001', name: '途越上海体验中心', longitude: 121.4737, latitude: 31.2304 },
    ]);
    expect(container.querySelector('.mock-map__marker')).not.toBeNull();
    provider.destroy();
    expect(container.querySelector('.mock-map')).toBeNull();
  });

  it('builds a one-tap navigation URL from coordinates', () => {
    const url = buildNavigationUrl({
      name: '途越上海体验中心',
      longitude: 121.4737,
      latitude: 31.2304,
    });
    expect(url).toContain('https://uri.amap.com/navigation?');
    expect(url).toContain('to=121.473700%2C31.230400');
    expect(url).toContain('coordinate=gaode');
    expect(url).toContain('mode=car');
  });

  it('places markers by longitude / latitude instead of list order', () => {
    const container = document.createElement('div');
    const provider = createMapProvider();

    provider.render(container, [
      { id: 'dealer-cd-001', name: '途越成都高新体验中心', longitude: 104.0667, latitude: 30.5728 },
      { id: 'dealer-sh-001', name: '途越上海体验中心', longitude: 121.4737, latitude: 31.2304 },
      { id: 'dealer-bj-001', name: '途越北京体验中心', longitude: 116.4074, latitude: 39.9042 },
    ]);

    const positionOf = (id: string): { left: number; top: number } => {
      const marker = container.querySelector<HTMLElement>(`[data-marker-id="${id}"]`);
      return {
        left: Number.parseFloat(marker?.style.left ?? '0'),
        top: Number.parseFloat(marker?.style.top ?? '0'),
      };
    };

    // 经度决定左右：成都最西、上海最东
    expect(positionOf('dealer-cd-001').left).toBeLessThan(positionOf('dealer-bj-001').left);
    expect(positionOf('dealer-bj-001').left).toBeLessThan(positionOf('dealer-sh-001').left);
    // 纬度决定上下：北京最北
    expect(positionOf('dealer-bj-001').top).toBeLessThan(positionOf('dealer-sh-001').top);
  });

  it('fans out same-city dealers so two stores do not collapse into one dot', () => {
    const container = document.createElement('div');
    const provider = createMapProvider();

    provider.render(container, [
      { id: 'dealer-sh-001', name: '途越上海体验中心', longitude: 121.4737, latitude: 31.2304 },
      { id: 'dealer-sh-002', name: '途越上海浦东交付中心', longitude: 121.5413, latitude: 31.2216 },
    ]);

    const [first, second] = Array.from(
      container.querySelectorAll<HTMLElement>('.mock-map__marker'),
    ).map((marker) => ({
      left: Number.parseFloat(marker.style.left),
      top: Number.parseFloat(marker.style.top),
    }));

    expect(first && second).toBeTruthy();
    const gap = Math.hypot((first!.left - second!.left) * 1.6, first!.top - second!.top);
    expect(gap).toBeGreaterThan(2);
  });

  it('keeps the coordinate text and flips the label side for markers near the right edge', () => {
    const container = document.createElement('div');
    const provider = createMapProvider();

    provider.render(container, [
      { id: 'dealer-sh-001', name: '途越上海体验中心', longitude: 121.4737, latitude: 31.2304 },
    ]);

    const marker = container.querySelector<HTMLElement>('[data-marker-id="dealer-sh-001"]');
    // 坐标仍是标记的文本内容，需求核对与用例都靠它确认「按坐标排布」
    expect(marker?.textContent).toContain('121.4737, 31.2304');
    // 上海偏东，标签要挂在左侧，否则会被容器裁掉
    expect(marker?.dataset.side).toBe('left');
    expect(marker?.getAttribute('aria-label')).toContain('途越上海体验中心');
  });
});
