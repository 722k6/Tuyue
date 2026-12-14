// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * 腾讯地图适配器专项（US-MAP-01 地图功能测试）。
 *
 * 真实 SDK 在 CI / jsdom 里不可用，所以这里用「注入一个契约相同的假 SDK」来验证
 * 真实分支真的按经纬度打点、按 id 联动；加载失败与非合规配置则验证降级路径。
 * 只断言适配器对外契约（容器、data-*、回调），不依赖腾讯 SDK 内部实现。
 */

interface FakeGeometry {
  id: string;
  position: { getLat(): number; getLng(): number };
  properties?: Record<string, unknown>;
  styleId: string;
}

const state = {
  maps: [] as Array<{ el: HTMLElement; destroyed: boolean; fitted: number }>,
  layers: [] as Array<{
    geometries: FakeGeometry[];
    listeners: Record<string, (e: unknown) => void>;
  }>,
};

class FakeLatLng {
  constructor(
    private readonly lat: number,
    private readonly lng: number,
  ) {}
  getLat(): number {
    return this.lat;
  }
  getLng(): number {
    return this.lng;
  }
}

class FakeLatLngBounds {
  points: FakeLatLng[] = [];
  extend(point: FakeLatLng): void {
    this.points.push(point);
  }
}

class FakeMap {
  destroyed = false;
  fitted = 0;
  constructor(readonly el: HTMLElement) {
    state.maps.push(this);
  }
  setCenter(): void {}
  setZoom(): void {}
  fitBounds(bounds: FakeLatLngBounds): void {
    this.fitted = bounds.points.length;
  }
  destroy(): void {
    this.destroyed = true;
  }
}

class FakeMarkerStyle {
  constructor(readonly options: Record<string, unknown>) {}
}

class FakeMultiMarker {
  private readonly record: {
    geometries: FakeGeometry[];
    listeners: Record<string, (e: unknown) => void>;
  };
  constructor(options: { geometries: FakeGeometry[] }) {
    this.record = { geometries: options.geometries, listeners: {} };
    state.layers.push(this.record);
  }
  setGeometries(geometries: FakeGeometry[]): void {
    this.record.geometries = geometries;
  }
  on(event: string, handler: (e: unknown) => void): void {
    this.record.listeners[event] = handler;
  }
  setMap(): void {}
}

function makeFakeTMap(): unknown {
  return {
    LatLng: FakeLatLng,
    LatLngBounds: FakeLatLngBounds,
    Map: FakeMap,
    MarkerStyle: FakeMarkerStyle,
    MultiMarker: FakeMultiMarker,
  };
}

const markers = [
  { id: 'dealer-sh-001', name: '途越上海体验中心', longitude: 121.4737, latitude: 31.2304 },
  { id: 'dealer-bj-001', name: '途越北京体验中心', longitude: 116.4074, latitude: 39.9042 },
];

/** 每条用例重新加载模块：适配器内有 SDK 单例缓存，复用会把上一轮结果带过来。 */
async function loadProviderClass(): Promise<
  new () => import('../src/features/dealer/map').MapProvider
> {
  vi.resetModules();
  const mod = await import('../src/features/dealer/map/tencent-map-provider');
  return mod.TencentMapProvider;
}

function injectedSdkScripts(): HTMLScriptElement[] {
  return [...document.head.querySelectorAll<HTMLScriptElement>('script[src*="map.qq.com"]')];
}

describe('TencentMapProvider 真实地图适配（US-MAP-01）', () => {
  beforeEach(() => {
    state.maps.length = 0;
    state.layers.length = 0;
    delete (window as { TMap?: unknown }).TMap;
    injectedSdkScripts().forEach((script) => script.remove());
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    injectedSdkScripts().forEach((script) => script.remove());
    delete (window as { TMap?: unknown }).TMap;
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('SDK 就绪时渲染真实地图，并按经纬度打点、按 id 联动', async () => {
    vi.stubEnv('VITE_MAP_PROVIDER', 'tencent');
    (window as { TMap?: unknown }).TMap = makeFakeTMap();
    const TencentMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const clicked: string[] = [];
    const provider = new TencentMapProvider();
    provider.render(container, markers, {
      focusId: 'dealer-bj-001',
      onMarkerClick: (id) => clicked.push(id),
    });

    await vi.waitFor(() => expect(container.querySelector('.tencent-map')).not.toBeNull());

    // 真实地图分支不应再保留占位地图
    expect(container.querySelector('.mock-map')).toBeNull();
    expect(state.maps).toHaveLength(1);
    expect(state.maps[0]?.fitted).toBe(markers.length);
    expect(state.maps[0]?.el).toBe(container.querySelector('.tencent-map'));

    const geometries = state.layers[0]?.geometries ?? [];
    expect(geometries.map((g) => g.id)).toEqual(markers.map((m) => m.id));
    expect(geometries[0]?.position.getLng()).toBe(121.4737);
    expect(geometries[0]?.position.getLat()).toBe(31.2304);
    expect(geometries[1]?.styleId).toBe('focused');

    // 无障碍层与测试契约：每个点都能按 id 找到，并带四位小数经纬度
    const buttons = [...container.querySelectorAll<HTMLButtonElement>('.mock-map__marker')];
    expect(buttons).toHaveLength(markers.length);
    expect(buttons[0]?.dataset.longitude).toBe('121.4737');
    expect(buttons[0]?.dataset.latitude).toBe('31.2304');
    expect(
      container.querySelector('[data-marker-id="dealer-bj-001"]')?.getAttribute('data-focused'),
    ).toBe('true');

    buttons[0]?.click();
    expect(clicked).toEqual(['dealer-sh-001']);

    provider.destroy();
    expect(state.maps[0]?.destroyed).toBe(true);
    container.remove();
  });

  it('SDK 脚本加载失败时降级为示意地图，点位与联动不丢', async () => {
    vi.stubEnv('VITE_MAP_PROVIDER', 'tencent');
    const TencentMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const clicked: string[] = [];
    const provider = new TencentMapProvider();
    provider.render(container, markers, { onMarkerClick: (id) => clicked.push(id) });

    // 弱网 / 被拦截：SDK 请求直接失败
    expect(injectedSdkScripts()).toHaveLength(1);
    injectedSdkScripts()[0]?.dispatchEvent(new Event('error'));

    await vi.waitFor(() => {
      expect(container.querySelector('.mock-map')).not.toBeNull();
      expect(container.querySelector('.tencent-map')).toBeNull();
    });

    const points = container.querySelectorAll('.mock-map__marker');
    expect(points).toHaveLength(markers.length);
    // 示意地图按 id 排序布局，取点不要按数组下标，按 id 定位
    container.querySelector<HTMLButtonElement>('[data-marker-id="dealer-sh-001"]')?.click();
    expect(clicked).toEqual(['dealer-sh-001']);

    provider.destroy();
    container.remove();
  });

  it('非合规图源配置（如 osm / leaflet）直接降级，且不请求任何第三方 SDK', async () => {
    vi.stubEnv('VITE_MAP_PROVIDER', 'osm');
    const TencentMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const provider = new TencentMapProvider();
    provider.render(container, markers);

    await vi.waitFor(() => expect(container.querySelector('.mock-map')).not.toBeNull());
    expect(injectedSdkScripts()).toHaveLength(0);
    expect(state.maps).toHaveLength(0);

    provider.destroy();
    container.remove();
  });

  /**
   * 已知缺陷（见 Issue #70）：真实地图模式下重渲染不会移除上一份地图容器，
   * 页面每次选中门店 / 筛选都会再叠一层 `.tencent-map`，无障碍标记成倍重复。
   * 修复后把 `it.fails` 改回 `it`。
   */
  it.fails('真实地图重渲染应移除上一份容器，不叠加 DOM', async () => {
    vi.stubEnv('VITE_MAP_PROVIDER', 'tencent');
    (window as { TMap?: unknown }).TMap = makeFakeTMap();
    const TencentMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const provider = new TencentMapProvider();
    provider.render(container, markers, { focusId: 'dealer-sh-001' });
    await vi.waitFor(() => expect(container.querySelectorAll('.tencent-map')).toHaveLength(1));

    provider.render(container, markers, { focusId: 'dealer-bj-001' });
    await vi.waitFor(() => expect(container.querySelectorAll('.tencent-map')).toHaveLength(1));

    expect(container.querySelectorAll('.mock-map__marker')).toHaveLength(markers.length);
    container.remove();
  });
});
