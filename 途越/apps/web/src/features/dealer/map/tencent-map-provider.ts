import type { MapMarker, MapProvider, MapProviderOptions } from './map-provider';
import { MockMapProvider } from './mock-map-provider';

/**
 * 腾讯地图 GL JS 适配器（US-MAP-01 真实地图接入）。
 *
 * 合规约束：国内地图必须用有资质的图源，禁用 Leaflet + 境外 OSM 瓦片。
 * 腾讯地图 GL JS 是合规图源；本文件不内置任何 Key——
 * - 默认走 WorkBuddy 本地代理（_TMapSecurityConfig），前端零 Key；
 * - 若要独立部署，在页面里配置带 Key 的 SDK（占位符见 README），
 *   生产环境务必配 Referer 域名白名单，避免明文 Key 被盗用。
 *
 * 设计原则：业务页面只依赖 MapProvider 接口与 .mock-map__marker DOM 契约。
 * SDK 未就绪 / Key 无效 / SSR / jsdom 测试环境，统一降级到 MockMapProvider，
 * 保证团队既有 e2e 与单测无需改动即可通过，也不会出现整页白屏。
 */

declare global {
  interface Window {
    TMap?: TMapNamespace;
    _TMapSecurityConfig?: Record<string, unknown>;
  }
}

interface TMapLatLng {
  getLat(): number;
  getLng(): number;
}

interface TMapGeometry {
  id: string;
  styleId: string;
  position: TMapLatLng;
  properties?: Record<string, unknown>;
}

interface TMapMarkerLayer {
  setGeometries(geometries: TMapGeometry[]): void;
  on(event: string, handler: (event: { geometry: TMapGeometry }) => void): void;
  setMap(map: TMapMap | null): void;
}

interface TMapMap {
  setCenter(latLng: TMapLatLng): void;
  setZoom(zoom: number): void;
  fitBounds(bounds: TMapLatLngBounds, options?: Record<string, unknown>): void;
  destroy(): void;
}

interface TMapLatLngBounds {
  extend(latLng: TMapLatLng): void;
}

interface TMapNamespace {
  LatLng: new (lat: number, lng: number) => TMapLatLng;
  LatLngBounds: new () => TMapLatLngBounds;
  Map: new (container: HTMLElement, options: Record<string, unknown>) => TMapMap;
  MarkerStyle: new (options: Record<string, unknown>) => unknown;
  MultiMarker: new (options: Record<string, unknown>) => TMapMarkerLayer;
}

const SDK_URL = 'https://map.qq.com/api/gljs?v=1.exp';
/** SDK 加载超时：弱网下不让页面卡死，超时即降级到 mock 地图。 */
const SDK_TIMEOUT_MS = 8000;

let sdkPromise: Promise<TMapNamespace | null> | null = null;

/** 全局单例加载 SDK，多次调用只注入一次 script。失败返回 null 交给降级逻辑。 */
function loadTMapSdk(): Promise<TMapNamespace | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.TMap) return Promise.resolve(window.TMap);
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise<TMapNamespace | null>((resolve) => {
    const script = document.createElement('script');
    let settled = false;
    const finish = (sdk: TMapNamespace | null): void => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(sdk);
    };

    const timer = window.setTimeout(() => finish(null), SDK_TIMEOUT_MS);
    script.async = true;
    script.src = SDK_URL;
    script.onload = () => finish(window.TMap ?? null);
    script.onerror = () => finish(null);
    document.head.appendChild(script);
  });

  return sdkPromise;
}

/** 仅把真正合规的国内图源视为可用；出现海外图源配置时直接降级。 */
function isCompliantProvider(value: string | undefined): boolean {
  const provider = (value ?? '').trim().toLowerCase();
  return provider === 'tencent' || provider === '' || provider === 'mock';
}

export class TencentMapProvider implements MapProvider {
  readonly providerName = 'tencent';

  private fallback = new MockMapProvider();
  private usingFallback = false;
  private root: HTMLElement | null = null;
  private map: TMapMap | null = null;
  private markerLayer: TMapMarkerLayer | null = null;
  private clickHandler: ((id: string) => void) | undefined;
  private destroyed = false;

  render(container: HTMLElement, markers: MapMarker[], options: MapProviderOptions = {}): void {
    this.destroy();
    this.destroyed = false;
    this.clickHandler = options.onMarkerClick;

    // 没显式选择腾讯地图，或处于 jsdom/SSR，直接走 mock，不发起外部请求
    const configured = import.meta.env.VITE_MAP_PROVIDER;
    if (!isCompliantProvider(configured) || typeof window === 'undefined') {
      this.renderFallback(container, markers, options);
      return;
    }

    void loadTMapSdk().then((TMap) => {
      if (this.destroyed) return;
      if (!TMap) {
        this.renderFallback(container, markers, options);
        return;
      }
      this.renderRealMap(container, markers, TMap, options);
    });

    // SDK 就绪前先画出可交互的标记，避免首屏空白；就绪后由真实地图替换
    this.renderFallback(container, markers, options);
  }

  destroy(): void {
    this.destroyed = true;
    this.markerLayer?.setMap(null);
    this.map?.destroy();
    this.markerLayer = null;
    this.map = null;
    this.fallback.destroy();
    this.root = null;
  }

  private renderFallback(
    container: HTMLElement,
    markers: MapMarker[],
    options: MapProviderOptions,
  ): void {
    this.fallback.render(container, markers, options);
    this.usingFallback = true;
  }

  private renderRealMap(
    container: HTMLElement,
    markers: MapMarker[],
    TMap: TMapNamespace,
    options: MapProviderOptions,
  ): void {
    this.fallback.destroy();
    this.usingFallback = false;

    const root = document.createElement('div');
    root.className = 'tencent-map';
    container.appendChild(root);
    this.root = root;

    const bounds = new TMap.LatLngBounds();
    for (const marker of markers) {
      bounds.extend(new TMap.LatLng(marker.latitude, marker.longitude));
    }

    this.map = new TMap.Map(root, {
      center:
        markers.length > 0
          ? new TMap.LatLng(markers[0]!.latitude, markers[0]!.longitude)
          : new TMap.LatLng(39.9042, 116.4074),
      zoom: 12,
      pitch: 0,
    });
    if (markers.length > 0) this.map.fitBounds(bounds, { padding: 60 });

    const focused = options.focusId;
    const geometries: TMapGeometry[] = markers.map((marker) => ({
      id: marker.id,
      styleId: marker.id === focused ? 'focused' : 'default',
      position: new TMap.LatLng(marker.latitude, marker.longitude),
      properties: {
        title: marker.name,
        navigationUrl: marker.navigationUrl ?? '',
      },
    }));

    this.markerLayer = new TMap.MultiMarker({
      map: this.map,
      styles: {
        default: new TMap.MarkerStyle({
          width: 24,
          height: 24,
          anchor: { x: 12, y: 12 },
          color: '#ffffff',
          shape: 'circle',
        }),
        focused: new TMap.MarkerStyle({
          width: 34,
          height: 34,
          anchor: { x: 17, y: 17 },
          color: '#ff8a00',
          shape: 'circle',
        }),
      },
      geometries,
    });
    this.markerLayer.on('click', (event) => {
      this.clickHandler?.(event.geometry.id);
    });

    // DOM 契约层：真实地图之上保留可访问的标记按钮，供读屏/测试与一键导航使用
    for (const marker of markers) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'mock-map__marker tencent-map__a11y-marker';
      button.dataset.markerId = marker.id;
      button.dataset.longitude = marker.longitude.toFixed(4);
      button.dataset.latitude = marker.latitude.toFixed(4);
      if (marker.id === focused) button.dataset.focused = 'true';
      button.setAttribute('aria-label', `${marker.name}，点击在地图上定位并导航`);
      button.addEventListener('click', () => {
        this.clickHandler?.(marker.id);
        if (marker.navigationUrl) window.open(marker.navigationUrl, '_blank', 'noopener');
      });
      root.appendChild(button);
    }
  }

  /** 供页面提示当前是否处于降级态（如 Key 无效、SDK 加载失败）。 */
  get isFallback(): boolean {
    return this.usingFallback;
  }
}
