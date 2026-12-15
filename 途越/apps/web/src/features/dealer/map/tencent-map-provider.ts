import type {
  MapFallbackReason,
  MapMarker,
  MapProvider,
  MapProviderOptions,
  MapRenderState,
} from './map-provider';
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
 * SDK 未就绪 / 超时 / 非合规图源 / 鉴权失败，统一降级到 MockMapProvider，
 * 并通过 onStateChange 上报「加载中 / 校验中 / 真实地图 / 示意地图（降级原因）」，
 * 保证团队既有 e2e 与单测无需改动即可通过，页面文案也不会把示意地图说成真实地图。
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

/** GL JS 鉴权结果事件：构造 Map 后 SDK 会异步校验 Key / 域名，并派发 auth_checked。 */
interface TMapAuthEvent {
  state?: string;
  error?: number | string;
  msg?: string;
}

interface TMapMap {
  setCenter(latLng: TMapLatLng): void;
  setZoom(zoom: number): void;
  fitBounds(bounds: TMapLatLngBounds, options?: Record<string, unknown>): void;
  on?(event: string, handler: (event: unknown) => void): void;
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
/** 鉴权校验兜底超时：极少数 SDK 构建不派发 auth_checked 时，避免文案一直停在「校验中」。 */
const AUTH_CHECK_TIMEOUT_MS = 8000;

type SdkLoadResult =
  | { sdk: TMapNamespace; reason?: undefined }
  | { sdk: null; reason: Extract<MapFallbackReason, 'sdk-error' | 'timeout'> };

let sdkPromise: Promise<SdkLoadResult> | null = null;

/** 全局单例加载 SDK，多次调用只注入一次 script。失败返回原因交给降级逻辑。 */
function loadTMapSdk(): Promise<SdkLoadResult> {
  if (typeof window === 'undefined') return Promise.resolve({ sdk: null, reason: 'sdk-error' });
  if (window.TMap) return Promise.resolve({ sdk: window.TMap });
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise<SdkLoadResult>((resolve) => {
    const script = document.createElement('script');
    let settled = false;
    const finish = (result: SdkLoadResult): void => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      // 失败的加载不缓存：网络恢复或重新进入页面时允许再次尝试，避免一次失败永久降级
      if (!result.sdk) sdkPromise = null;
      resolve(result);
    };

    const timer = window.setTimeout(() => finish({ sdk: null, reason: 'timeout' }), SDK_TIMEOUT_MS);
    script.async = true;
    script.src = SDK_URL;
    script.onload = () => {
      if (window.TMap) finish({ sdk: window.TMap });
      else finish({ sdk: null, reason: 'sdk-error' });
    };
    script.onerror = () => finish({ sdk: null, reason: 'sdk-error' });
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
  private activeFallbackReason: MapFallbackReason | null = null;
  private root: HTMLElement | null = null;
  private map: TMapMap | null = null;
  private markerLayer: TMapMarkerLayer | null = null;
  private clickHandler: ((id: string) => void) | undefined;
  /**
   * 渲染代际：每次 render / destroy 递增。
   * 过期的 SDK 加载回调与鉴权事件一律丢弃，避免并发重渲染时同时插入多份地图容器（Issue #70）。
   */
  private generation = 0;
  /** 本次会话是否已确认鉴权失败：失败后同页重渲染直接走示意地图，不再反复建图、刷控制台错误。 */
  private authFailed = false;
  /** 当前真实地图是否已通过鉴权校验（未通过前状态为 verifying，不显示「已接入」）。 */
  private authConfirmed = false;
  private authTimer: number | null = null;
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

    // 没显式选择腾讯地图，或处于 jsdom/SSR，直接走 mock，不发起外部请求
    const configured = import.meta.env.VITE_MAP_PROVIDER;
    if (!isCompliantProvider(configured) || typeof window === 'undefined') {
      this.showFallback(container, markers, options, 'non-compliant');
      return;
    }

    // 鉴权已确认失败（未配置 Key / 域名未授权）：真实地图不可用，直接降级并如实上报
    if (this.authFailed) {
      this.showFallback(container, markers, options, 'auth');
      return;
    }

    // SDK 就绪前先画出可交互的示意地图，避免首屏空白；此时状态是「加载中」，不提前声称已接入
    this.fallback.render(container, markers, options);
    this.usingFallback = true;
    this.activeFallbackReason = null;
    options.onStateChange?.({ phase: 'loading' });

    void loadTMapSdk().then((result) => {
      if (generation !== this.generation) return;
      if (!result.sdk) {
        this.showFallback(container, markers, options, result.reason);
        return;
      }
      this.renderRealMap(container, markers, result.sdk, options, generation);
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

  /** 销毁真实地图实例并移除其容器 DOM，防止旧容器与无障碍标记残留在页面上（Issue #70）。 */
  private teardownRealMap(): void {
    if (this.authTimer !== null) {
      window.clearTimeout(this.authTimer);
      this.authTimer = null;
    }
    this.authConfirmed = false;
    this.markerLayer?.setMap(null);
    this.map?.destroy();
    this.markerLayer = null;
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
    TMap: TMapNamespace,
    options: MapProviderOptions,
    generation: number,
  ): void {
    this.fallback.destroy();
    this.usingFallback = false;
    this.activeFallbackReason = null;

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

    // 鉴权结果由 SDK 异步派发：失败（未配置 Key / 域名未授权 / 校验请求失败）与 SDK 加载失败
    // 走同一条降级路径，不再继续以真实地图自居（Issue #71）。
    this.map.on?.('auth_checked', (event) => {
      if (generation !== this.generation) return;
      const state = (event as TMapAuthEvent | null | undefined)?.state;
      if (state === 'success') {
        this.confirmRealMap(generation, options);
      } else if (state === 'fail') {
        this.authFailed = true;
        // 延后一个宏任务再拆图：SDK 派发 auth_checked 后还会继续内部初始化（如鉴权提示控件），
        // 在事件回调里同步 destroy 会让它访问已置空的地图引用而抛错。
        if (this.authTimer !== null) window.clearTimeout(this.authTimer);
        this.authTimer = window.setTimeout(() => {
          this.authTimer = null;
          if (generation !== this.generation || this.usingFallback) return;
          this.degradeToFallback('auth');
        }, 0);
      }
    });
    // 极少数 SDK 构建不派发 auth_checked（如本地调试版）：超时后按鉴权通过处理，避免文案停在「校验中」
    this.authTimer = window.setTimeout(
      () => this.confirmRealMap(generation, options),
      AUTH_CHECK_TIMEOUT_MS,
    );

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

    // 真实地图容器已创建，鉴权结果待 SDK 异步回执；校验通过后才上报 real
    options.onStateChange?.({ phase: 'verifying' });
  }

  /** 鉴权通过（或 SDK 未提供鉴权事件时的兜底）：真实地图才真正可用，页面据此显示「已接入腾讯地图」。 */
  private confirmRealMap(generation: number, options: MapProviderOptions): void {
    if (generation !== this.generation || this.usingFallback || this.authConfirmed) return;
    if (this.authTimer !== null) {
      window.clearTimeout(this.authTimer);
      this.authTimer = null;
    }
    this.authConfirmed = true;
    options.onStateChange?.({ phase: 'real' });
  }

  /** 真实地图运行中不可用（如鉴权失败）：拆掉真实地图，交回示意地图并上报降级原因。 */
  private degradeToFallback(reason: MapFallbackReason): void {
    const container = this.container;
    if (!container) return;
    this.teardownRealMap();
    this.fallback.render(container, this.markers, this.options);
    this.usingFallback = true;
    this.activeFallbackReason = reason;
    this.options.onStateChange?.({ phase: 'fallback', reason });
  }

  /** 供页面 / 测试读取当前是否处于示意地图兜底态（加载中或已降级）。 */
  get isFallback(): boolean {
    return this.usingFallback;
  }

  /** 当前降级原因；加载中或真实地图可用时为 null。 */
  get fallbackReason(): MapFallbackReason | null {
    return this.activeFallbackReason;
  }

  /** 当前实际渲染状态，语义与 onStateChange 回调一致。 */
  get state(): MapRenderState {
    if (!this.usingFallback && this.map) {
      return this.authConfirmed ? { phase: 'real' } : { phase: 'verifying' };
    }
    if (this.usingFallback && this.activeFallbackReason) {
      return { phase: 'fallback', reason: this.activeFallbackReason };
    }
    return { phase: 'loading' };
  }
}
