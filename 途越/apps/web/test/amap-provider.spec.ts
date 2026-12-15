// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapRenderState } from '../src/features/dealer/map';

/**
 * 高德地图适配器专项：与 tencent-map-provider.spec.ts 同样注入契约相同的假 SDK，
 * 验证真实分支按经纬度打点、按 id 联动，以及加载失败 / 超时 / 非合规 / 缺 Key 的降级路径。
 */

const state = {
  maps: [] as FakeMap[],
  markers: [] as FakeMarker[],
};

class FakeMap {
  destroyed = false;
  added: FakeMarker[] = [];
  fitted = 0;
  constructor(readonly el: HTMLElement) {
    state.maps.push(this);
  }
  add(overlays: FakeMarker[]): void {
    this.added.push(...overlays);
  }
  setFitView(overlays: FakeMarker[] = []): void {
    this.fitted = overlays.length;
  }
  destroy(): void {
    this.destroyed = true;
  }
}

class FakeMarker {
  private readonly listeners: Record<string, Array<() => void>> = {};
  constructor(readonly options: Record<string, unknown>) {
    state.markers.push(this);
  }
  on(event: string, handler: () => void): void {
    (this.listeners[event] ??= []).push(handler);
  }
  emit(event: string): void {
    for (const handler of this.listeners[event] ?? []) handler();
  }
}

function makeFakeAMap(): unknown {
  return { Map: FakeMap, Marker: FakeMarker };
}

const markers = [
  { id: 'dealer-sh-001', name: '途越上海体验中心', longitude: 121.4737, latitude: 31.2304 },
  { id: 'dealer-bj-001', name: '途越北京体验中心', longitude: 116.4074, latitude: 39.9042 },
];

async function loadProviderClass(): Promise<
  new () => import('../src/features/dealer/map').MapProvider & {
    isFallback: boolean;
    fallbackReason: string | null;
  }
> {
  vi.resetModules();
  const mod = await import('../src/features/dealer/map/amap-provider');
  return mod.AmapMapProvider;
}

function injectedSdkScripts(): HTMLScriptElement[] {
  return [...document.head.querySelectorAll<HTMLScriptElement>('script[src*="webapi.amap.com"]')];
}

function stubAmapEnv(): void {
  vi.stubEnv('VITE_MAP_PROVIDER', 'amap');
  vi.stubEnv('VITE_AMAP_KEY', 'test-key');
  vi.stubEnv('VITE_AMAP_SECURITY_CODE', 'test-security-code');
}

describe('AmapMapProvider 真实地图适配', () => {
  beforeEach(() => {
    state.maps.length = 0;
    state.markers.length = 0;
    delete (window as { AMap?: unknown }).AMap;
    delete (window as { _AMapSecurityConfig?: unknown })._AMapSecurityConfig;
    injectedSdkScripts().forEach((script) => script.remove());
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    injectedSdkScripts().forEach((script) => script.remove());
    delete (window as { AMap?: unknown }).AMap;
    delete (window as { _AMapSecurityConfig?: unknown })._AMapSecurityConfig;
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('SDK 就绪时渲染真实地图，并按经纬度打点、按 id 联动', async () => {
    stubAmapEnv();
    const AmapMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const clicked: string[] = [];
    const states: MapRenderState[] = [];
    const provider = new AmapMapProvider();
    provider.render(container, markers, {
      focusId: 'dealer-bj-001',
      onMarkerClick: (id) => clicked.push(id),
      onStateChange: (s) => states.push(s),
    });

    expect(states).toEqual([{ phase: 'loading' }]);
    expect(window._AMapSecurityConfig).toEqual({ securityJsCode: 'test-security-code' });
    expect(injectedSdkScripts()[0]?.src).toContain('key=test-key');
    (window as { AMap?: unknown }).AMap = makeFakeAMap();
    injectedSdkScripts()[0]?.dispatchEvent(new Event('load'));

    await vi.waitFor(() => expect(container.querySelector('.amap-map')).not.toBeNull());

    expect(container.querySelector('.mock-map')).toBeNull();
    expect(state.maps).toHaveLength(1);
    expect(state.maps[0]?.el).toBe(container.querySelector('.amap-map'));
    expect(state.maps[0]?.fitted).toBe(markers.length);

    expect(state.markers.map((m) => m.options.position)).toEqual([
      [121.4737, 31.2304],
      [116.4074, 39.9042],
    ]);
    expect(state.markers[0]?.options.title).toBe('途越上海体验中心');

    const buttons = [...container.querySelectorAll<HTMLButtonElement>('.mock-map__marker')];
    expect(buttons).toHaveLength(markers.length);
    expect(buttons[0]?.dataset.longitude).toBe('121.4737');
    expect(buttons[0]?.dataset.latitude).toBe('31.2304');
    expect(
      container.querySelector('[data-marker-id="dealer-bj-001"]')?.getAttribute('data-focused'),
    ).toBe('true');
    expect(states.at(-1)).toEqual({ phase: 'real' });
    expect(provider.isFallback).toBe(false);

    state.markers[0]?.emit('click');
    expect(clicked).toEqual(['dealer-sh-001']);
    buttons[1]?.click();
    expect(clicked).toEqual(['dealer-sh-001', 'dealer-bj-001']);

    provider.destroy();
    expect(state.maps[0]?.destroyed).toBe(true);
    expect(container.querySelector('.amap-map')).toBeNull();
    container.remove();
  });

  it('SDK 脚本加载失败时降级为示意地图，点位与联动不丢', async () => {
    stubAmapEnv();
    const AmapMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const clicked: string[] = [];
    const states: MapRenderState[] = [];
    const provider = new AmapMapProvider();
    provider.render(container, markers, {
      onMarkerClick: (id) => clicked.push(id),
      onStateChange: (s) => states.push(s),
    });

    expect(injectedSdkScripts()).toHaveLength(1);
    injectedSdkScripts()[0]?.dispatchEvent(new Event('error'));

    await vi.waitFor(() => expect(container.querySelector('.mock-map')).not.toBeNull());
    expect(container.querySelector('.amap-map')).toBeNull();
    expect(provider.isFallback).toBe(true);
    expect(provider.fallbackReason).toBe('sdk-error');
    expect(states.at(-1)).toEqual({ phase: 'fallback', reason: 'sdk-error' });

    expect(container.querySelectorAll('.mock-map__marker')).toHaveLength(markers.length);
    container.querySelector<HTMLButtonElement>('[data-marker-id="dealer-sh-001"]')?.click();
    expect(clicked).toEqual(['dealer-sh-001']);

    provider.destroy();
    container.remove();
  });

  it('非 amap 配置直接降级，且不请求任何第三方 SDK', async () => {
    vi.stubEnv('VITE_MAP_PROVIDER', 'osm');
    const AmapMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const states: MapRenderState[] = [];
    const provider = new AmapMapProvider();
    provider.render(container, markers, { onStateChange: (s) => states.push(s) });

    await vi.waitFor(() => expect(container.querySelector('.mock-map')).not.toBeNull());
    expect(injectedSdkScripts()).toHaveLength(0);
    expect(state.maps).toHaveLength(0);
    expect(states).toEqual([{ phase: 'fallback', reason: 'non-compliant' }]);

    provider.destroy();
    container.remove();
  });

  it('缺少 Key 或安全密钥时直接降级并上报 auth，不加载 SDK', async () => {
    vi.stubEnv('VITE_MAP_PROVIDER', 'amap');
    vi.stubEnv('VITE_AMAP_KEY', '');
    const AmapMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const states: MapRenderState[] = [];
    const provider = new AmapMapProvider();
    provider.render(container, markers, { onStateChange: (s) => states.push(s) });

    await vi.waitFor(() => expect(container.querySelector('.mock-map')).not.toBeNull());
    expect(injectedSdkScripts()).toHaveLength(0);
    expect(provider.fallbackReason).toBe('auth');
    expect(states).toEqual([{ phase: 'fallback', reason: 'auth' }]);

    provider.destroy();
    container.remove();
  });

  it('SDK 加载超时后降级为示意地图，并上报 timeout', async () => {
    stubAmapEnv();
    const AmapMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const states: MapRenderState[] = [];
    const provider = new AmapMapProvider();
    vi.useFakeTimers();
    provider.render(container, markers, { onStateChange: (s) => states.push(s) });
    expect(states).toEqual([{ phase: 'loading' }]);

    await vi.advanceTimersByTimeAsync(8000);

    expect(container.querySelector('.mock-map')).not.toBeNull();
    expect(container.querySelector('.amap-map')).toBeNull();
    expect(provider.fallbackReason).toBe('timeout');
    expect(states.at(-1)).toEqual({ phase: 'fallback', reason: 'timeout' });

    provider.destroy();
    container.remove();
  });

  it('真实地图重渲染应移除上一份容器，不叠加 DOM', async () => {
    stubAmapEnv();
    (window as { AMap?: unknown }).AMap = makeFakeAMap();
    const AmapMapProvider = await loadProviderClass();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const provider = new AmapMapProvider();
    provider.render(container, markers, { focusId: 'dealer-sh-001' });
    await vi.waitFor(() => expect(container.querySelectorAll('.amap-map')).toHaveLength(1));

    provider.render(container, markers, { focusId: 'dealer-bj-001' });
    await vi.waitFor(() => expect(container.querySelectorAll('.amap-map')).toHaveLength(1));

    expect(container.querySelectorAll('.mock-map__marker')).toHaveLength(markers.length);
    expect(state.maps).toHaveLength(2);
    expect(state.maps[0]?.destroyed).toBe(true);
    expect(state.maps[0]?.el.isConnected).toBe(false);
    expect(
      container.querySelector('[data-marker-id="dealer-bj-001"]')?.getAttribute('data-focused'),
    ).toBe('true');

    provider.destroy();
    expect(container.querySelectorAll('.amap-map')).toHaveLength(0);
    container.remove();
  });
});
