// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapRenderState } from '../src/features/dealer/map';

/**
 * 腾讯地图适配器专项（US-MAP-01 地图功能测试）。
 *
 * 真实 SDK 在 CI / jsdom 里不可用，所以这里用「注入一个契约相同的假 SDK」来验证
 * 真实分支真的按经纬度打点、按 id 联动；加载失败、超时、鉴权失败与非合规配置则验证降级路径。
 * 只断言适配器对外契约（容器、data-*、回调、状态回调），不依赖腾讯 SDK 内部实现。
 */

interface FakeGeometry {
  id: string;
  position: { getLat(): number; getLng(): number };
  properties?: Record<string, unknown>;
  styleId: string;
}

const state = {
  maps: [] as FakeMap[],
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
  private readonly listeners: Record<string, Array<(event: unknown) => void>> = {};
  constructor(readonly el: HTMLElement) {
    state.maps.push(this);
  }
  setCenter(): void {}
  setZoom(): void {}
  fitBounds(bounds: FakeLatLngBounds): void {
    this.fitted = bounds.points.length;
  }
  /** 与 GL JS 的 Map#on('auth_checked', handler) 契约对齐，供用例模拟 SDK 派发鉴权结果。 */
  on(event: string, handler: (event: unknown) => void): void {
    (this.listeners[event] ??= []).push(handler);
  }
  emit(event: string, payload: unknown): void {
    for (const handler of this.listeners[event] ?? []) handler(payload);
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
  new () => import('../src/features/dealer/map').MapProvider & {
    isFallback: boolean;
    fallbackReason: string | null;
  }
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
    vi.useRealTimers();
  });

  it('SDK 就绪时渲染真实地图，并按经纬度打点、按 id 联动', async () => {
    vi.stubEnv('VITE_MAP_PROVIDER', 'tencent');
    (window as { TMap?: unknown }).TMap = makeFakeTMap();
    const TencentMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const clicked: string[] = [];
    const states: MapRenderState[] = [];
    const provider = new TencentMapProvider();
    provider.render(container, markers, {
      focusId: 'dealer-bj-001',
      onMarkerClick: (id) => clicked.push(id),
      onStateChange: (s) => states.push(s),
    });

    expect(states).toEqual([{ phase: 'loading' }]);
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

    // 真实地图容器已创建但鉴权结果未回执前，状态为 verifying，不提前声称已接入
    expect(states.at(-1)).toEqual({ phase: 'verifying' });

    // 鉴权通过后仍保持真实地图，状态进入 real
    state.maps[0]?.emit('auth_checked', { state: 'success' });
    expect(container.querySelector('.tencent-map')).not.toBeNull();
    expect(states.at(-1)).toEqual({ phase: 'real' });
    expect(provider.isFallback).toBe(false);

    buttons[0]?.click();
    expect(clicked).toEqual(['dealer-sh-001']);

    provider.destroy();
    expect(state.maps[0]?.destroyed).toBe(true);
    expect(container.querySelector('.tencent-map')).toBeNull();
    container.remove();
  });

  it('SDK 脚本加载失败时降级为示意地图，点位与联动不丢，并上报降级原因', async () => {
    vi.stubEnv('VITE_MAP_PROVIDER', 'tencent');
    const TencentMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const clicked: string[] = [];
    const states: MapRenderState[] = [];
    const provider = new TencentMapProvider();
    provider.render(container, markers, {
      onMarkerClick: (id) => clicked.push(id),
      onStateChange: (s) => states.push(s),
    });

    // 弱网 / 被拦截：SDK 请求直接失败
    expect(injectedSdkScripts()).toHaveLength(1);
    injectedSdkScripts()[0]?.dispatchEvent(new Event('error'));

    await vi.waitFor(() => {
      expect(container.querySelector('.mock-map')).not.toBeNull();
      expect(container.querySelector('.tencent-map')).toBeNull();
    });

    expect(provider.isFallback).toBe(true);
    expect(provider.fallbackReason).toBe('sdk-error');
    expect(states.at(-1)).toEqual({ phase: 'fallback', reason: 'sdk-error' });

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

    const states: MapRenderState[] = [];
    const provider = new TencentMapProvider();
    provider.render(container, markers, { onStateChange: (s) => states.push(s) });

    await vi.waitFor(() => expect(container.querySelector('.mock-map')).not.toBeNull());
    expect(injectedSdkScripts()).toHaveLength(0);
    expect(state.maps).toHaveLength(0);
    expect(states).toEqual([{ phase: 'fallback', reason: 'non-compliant' }]);

    provider.destroy();
    container.remove();
  });

  it('SDK 加载超时后降级为示意地图，并上报 timeout', async () => {
    vi.stubEnv('VITE_MAP_PROVIDER', 'tencent');
    const TencentMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const states: MapRenderState[] = [];
    const provider = new TencentMapProvider();
    vi.useFakeTimers();
    provider.render(container, markers, { onStateChange: (s) => states.push(s) });
    expect(states).toEqual([{ phase: 'loading' }]);

    await vi.advanceTimersByTimeAsync(8000);

    expect(container.querySelector('.mock-map')).not.toBeNull();
    expect(container.querySelector('.tencent-map')).toBeNull();
    expect(provider.fallbackReason).toBe('timeout');
    expect(states.at(-1)).toEqual({ phase: 'fallback', reason: 'timeout' });

    provider.destroy();
    container.remove();
  });

  /**
   * Issue #70：真实地图模式下重渲染不会移除上一份地图容器，
   * 页面每次选中门店 / 筛选都会再叠一层 `.tencent-map`，无障碍标记成倍重复。
   */
  it('真实地图重渲染应移除上一份容器，不叠加 DOM', async () => {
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
    // 上一份地图实例已销毁，旧容器已从 DOM 移除，聚焦态落到新容器上
    expect(state.maps).toHaveLength(2);
    expect(state.maps[0]?.destroyed).toBe(true);
    expect(state.maps[0]?.el.isConnected).toBe(false);
    expect(
      container.querySelector('[data-marker-id="dealer-bj-001"]')?.getAttribute('data-focused'),
    ).toBe('true');

    provider.destroy();
    expect(container.querySelectorAll('.tencent-map')).toHaveLength(0);
    container.remove();
  });

  it('SDK 尚未就绪时连续重渲染，只渲染最后一次，不会叠加容器', async () => {
    vi.stubEnv('VITE_MAP_PROVIDER', 'tencent');
    const TencentMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const provider = new TencentMapProvider();
    // 首屏 watcher 与 onMounted 可能先后触发两次 render，此时 SDK 仍在加载
    provider.render(container, markers, { focusId: 'dealer-sh-001' });
    provider.render(container, markers, { focusId: 'dealer-bj-001' });
    expect(injectedSdkScripts()).toHaveLength(1);

    (window as { TMap?: unknown }).TMap = makeFakeTMap();
    injectedSdkScripts()[0]?.dispatchEvent(new Event('load'));

    await vi.waitFor(() => expect(container.querySelectorAll('.tencent-map')).toHaveLength(1));
    expect(state.maps).toHaveLength(1);
    expect(container.querySelectorAll('.mock-map')).toHaveLength(0);
    expect(container.querySelectorAll('.mock-map__marker')).toHaveLength(markers.length);
    expect(
      container.querySelector('[data-marker-id="dealer-bj-001"]')?.getAttribute('data-focused'),
    ).toBe('true');

    provider.destroy();
    container.remove();
  });

  it('鉴权失败时降级为示意地图并上报 auth，重渲染不再反复创建真实地图', async () => {
    vi.stubEnv('VITE_MAP_PROVIDER', 'tencent');
    (window as { TMap?: unknown }).TMap = makeFakeTMap();
    const TencentMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const states: MapRenderState[] = [];
    const clicked: string[] = [];
    const provider = new TencentMapProvider();
    provider.render(container, markers, {
      focusId: 'dealer-sh-001',
      onMarkerClick: (id) => clicked.push(id),
      onStateChange: (s) => states.push(s),
    });
    await vi.waitFor(() => expect(container.querySelectorAll('.tencent-map')).toHaveLength(1));
    expect(states.at(-1)).toEqual({ phase: 'verifying' });

    // 未配置 Key / 域名未授权：GL JS 派发 auth_checked=FAIL，下一宏任务拆掉真实地图并降级
    state.maps[0]?.emit('auth_checked', { state: 'fail', error: 111, msg: '鉴权失败' });
    await vi.waitFor(() => expect(container.querySelector('.mock-map')).not.toBeNull());

    expect(container.querySelector('.tencent-map')).toBeNull();
    expect(container.querySelectorAll('.mock-map')).toHaveLength(1);
    expect(state.maps[0]?.destroyed).toBe(true);
    expect(state.maps[0]?.el.isConnected).toBe(false);
    expect(container.querySelectorAll('.mock-map__marker')).toHaveLength(markers.length);
    expect(provider.isFallback).toBe(true);
    expect(provider.fallbackReason).toBe('auth');
    expect(states.at(-1)).toEqual({ phase: 'fallback', reason: 'auth' });

    // 示意地图仍可联动
    container.querySelector<HTMLButtonElement>('[data-marker-id="dealer-sh-001"]')?.click();
    expect(clicked).toEqual(['dealer-sh-001']);

    // 已确认鉴权失败后，同页选中门店 / 筛选触发重渲染时直接走示意地图，不新建地图实例
    provider.render(container, markers, { focusId: 'dealer-bj-001' });
    await Promise.resolve();
    expect(state.maps).toHaveLength(1);
    expect(container.querySelectorAll('.tencent-map')).toHaveLength(0);
    expect(container.querySelectorAll('.mock-map')).toHaveLength(1);
    expect(states.at(-1)).toEqual({ phase: 'fallback', reason: 'auth' });
    expect(provider.fallbackReason).toBe('auth');

    provider.destroy();
    expect(container.querySelectorAll('.mock-map')).toHaveLength(0);
    container.remove();
  });
});
