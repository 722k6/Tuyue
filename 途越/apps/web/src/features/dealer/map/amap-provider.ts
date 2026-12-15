import type {
  MapFallbackReason,
  MapMarker,
  MapProvider,
  MapProviderOptions,
  MapRenderState,
} from './map-provider';
import { MockMapProvider } from './mock-map-provider';

/**
 * 高德地图 JS API 2.0 适配器。
 *
 * 合规约束：国内地图必须用有资质的图源。Key 与安全密钥只从环境变量读取
 * （VITE_AMAP_KEY / VITE_AMAP_SECURITY_CODE），不写入仓库。
 * 设计原则与 TencentMapProvider 一致：SDK 不可用 / 超时 / 缺 Key 时降级到
 * MockMapProvider，并通过 onStateChange 如实上报渲染状态。
 */

declare global {
  interface Window {
    AMap?: AMapNamespace;
    _AMapSecurityConfig?: Record<string, unknown>;
  }
}

interface AMapMarker {
  on(event: string, handler: () => void): void;
}

interface AMapMap {
  add(overlays: AMapMarker[]): void;
  setFitView(overlays?: AMapMarker[], immediately?: boolean, avoid?: number[]): void;
  destroy(): void;
}

interface AMapNamespace {
  Map: new (container: HTMLElement, options: Record<string, unknown>) => AMapMap;
  Marker: new (options: Record<string, unknown>) => AMapMarker;
}

const SDK_TIMEOUT_MS = 8000;

type SdkLoadResult =
  | { sdk: AMapNamespace; reason?: undefined }
  | { sdk: null; reason: Extract<MapFallbackReason, 'sdk-error' | 'timeout'> };

let sdkPromise: Promise<SdkLoadResult> | null = null;

/** 全局单例加载 SDK：安全密钥必须在脚本注入前写入，多次调用只注入一次 script。 */
function loadAMapSdk(key: string, securityCode: string): Promise<SdkLoadResult> {
  if (typeof window === 'undefined') return Promise.resolve({ sdk: null, reason: 'sdk-error' });
  if (window.AMap) return Promise.resolve({ sdk: window.AMap });
  if (sdkPromise) return sdkPromise;

  window._AMapSecurityConfig = { securityJsCode: securityCode };

  sdkPromise = new Promise<SdkLoadResult>((resolve) => {
    const script = document.createElement('script');
    let settled = false;
    const finish = (result: SdkLoadResult): void => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      // 失败的加载不缓存，网络恢复或重新进入页面时允许再次尝试
      if (!result.sdk) sdkPromise = null;
      resolve(result);
    };

    const timer = window.setTimeout(() => finish({ sdk: null, reason: 'timeout' }), SDK_TIMEOUT_MS);
    script.async = true;
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(key)}`;
    script.onload = () => {
      if (window.AMap) finish({ sdk: window.AMap });
      else finish({ sdk: null, reason: 'sdk-error' });
    };
    script.onerror = () => finish({ sdk: null, reason: 'sdk-error' });
    document.head.appendChild(script);
  });

  return sdkPromise;
}

export class AmapMapProvider implements MapProvider {
  readonly providerName = 'amap';

  private fallback = new MockMapProvider();
  private usingFallback = false;
  private activeFallbackReason: MapFallbackReason | null = null;
  private root: HTMLElement | null = null;
  private map: AMapMap | null = null;
  private clickHandler: ((id: string) => void) | undefined;
  /** 渲染代际：过期的 SDK 加载回调一律丢弃，避免并发重渲染叠加容器。 */
  private generation = 0;
  private container: HTMLElement | null = null;
  private markers: MapMarker[] = [];
  private options: MapProviderOptions = {};

  render(container: HTMLElement, markers: MapMarker[], options: MapProviderOptions = {}): void {
    this.destroy();
    const generation = this.generation;
    this.container = container;
    this.markers = markers;
    this.options = options;
    this.clickHandler = options.onMarkerClick;

    const configured = (import.meta.env.VITE_MAP_PROVIDER ?? '').trim().toLowerCase();
    if (configured !== 'amap' || typeof window === 'undefined') {
      this.showFallback(container, markers, options, 'non-compliant');
      return;
    }

    const key = (import.meta.env.VITE_AMAP_KEY ?? '').trim();
    const securityCode = (import.meta.env.VITE_AMAP_SECURITY_CODE ?? '').trim();
    if (!key || !securityCode) {
      this.showFallback(container, markers, options, 'auth');
      return;
    }

    // SDK 就绪前先画出可交互的示意地图，避免首屏空白
    this.fallback.render(container, markers, options);
    this.usingFallback = true;
    this.activeFallbackReason = null;
    options.onStateChange?.({ phase: 'loading' });

    void loadAMapSdk(key, securityCode).then((result) => {
      if (generation !== this.generation) return;
      if (!result.sdk) {
        this.showFallback(container, markers, options, result.reason);
        return;
      }
      this.renderRealMap(container, markers, result.sdk, options);
    });
  }

  destroy(): void {
    this.generation += 1;
    this.teardownRealMap();
    this.fallback.destroy();
    this.container = null;
    this.markers = [];
    this.options = {};
    this.usingFallback = false;
    this.activeFallbackReason = null;
  }

  private teardownRealMap(): void {
    this.map?.destroy();
    this.map = null;
    this.root?.remove();
    this.root = null;
  }

  private showFallback(
    container: HTMLElement,
    markers: MapMarker[],
    options: MapProviderOptions,
    reason: MapFallbackReason,
  ): void {
    this.fallback.render(container, markers, options);
    this.usingFallback = true;
    this.activeFallbackReason = reason;
    options.onStateChange?.({ phase: 'fallback', reason });
  }

  private renderRealMap(
    container: HTMLElement,
    markers: MapMarker[],
    AMap: AMapNamespace,
    options: MapProviderOptions,
  ): void {
    this.fallback.destroy();
    this.usingFallback = false;
    this.activeFallbackReason = null;

    const root = document.createElement('div');
    root.className = 'amap-map';
    container.appendChild(root);
    this.root = root;

    const first = markers[0];
    this.map = new AMap.Map(root, {
      center: first ? [first.longitude, first.latitude] : [116.4074, 39.9042],
      zoom: 12,
      viewMode: '2D',
    });

    const overlays: AMapMarker[] = markers.map((marker) => {
      const overlay = new AMap.Marker({
        position: [marker.longitude, marker.latitude],
        title: marker.name,
        anchor: 'center',
        zIndex: marker.id === options.focusId ? 120 : 100,
      });
      overlay.on('click', () => this.clickHandler?.(marker.id));
      return overlay;
    });
    if (overlays.length > 0) {
      this.map.add(overlays);
      this.map.setFitView(overlays, false, [60, 60, 60, 60]);
    }

    // DOM 契约层：真实地图之上保留可访问的标记按钮，供读屏/测试与一键导航使用
    for (const marker of markers) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'mock-map__marker amap-map__a11y-marker';
      button.dataset.markerId = marker.id;
      button.dataset.longitude = marker.longitude.toFixed(4);
      button.dataset.latitude = marker.latitude.toFixed(4);
      if (marker.id === options.focusId) button.dataset.focused = 'true';
      button.setAttribute('aria-label', `${marker.name}，点击在地图上定位并导航`);
      button.addEventListener('click', () => {
        this.clickHandler?.(marker.id);
        if (marker.navigationUrl) window.open(marker.navigationUrl, '_blank', 'noopener');
      });
      root.appendChild(button);
    }

    options.onStateChange?.({ phase: 'real' });
  }

  get isFallback(): boolean {
    return this.usingFallback;
  }

  get fallbackReason(): MapFallbackReason | null {
    return this.activeFallbackReason;
  }

  get state(): MapRenderState {
    if (!this.usingFallback && this.map) return { phase: 'real' };
    if (this.usingFallback && this.activeFallbackReason) {
      return { phase: 'fallback', reason: this.activeFallbackReason };
    }
    return { phase: 'loading' };
  }
}
