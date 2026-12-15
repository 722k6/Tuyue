export interface MapMarker {
  id: string;
  name: string;
  longitude: number;
  latitude: number;
  /** 一键导航目标高德 URI；由 store 按坐标生成，Mock 与真实地图共用。 */
  navigationUrl?: string | undefined;
}

/** 真实地图不可用时的降级原因，页面按它如实展示说明文案。 */
export type MapFallbackReason = 'sdk-error' | 'timeout' | 'non-compliant' | 'auth';

/**
 * 地图实际渲染状态：
 * - loading：SDK 尚未就绪，先显示示意地图兜底，此时不能声称已接入真实地图
 * - verifying：真实地图容器已创建，SDK 正在异步校验 Key / 域名授权
 * - real：鉴权通过，真实地图可用
 * - fallback：真实地图不可用（加载失败 / 超时 / 非合规图源 / 鉴权失败），当前为示意地图
 */
export type MapRenderState =
  | { phase: 'loading' }
  | { phase: 'verifying' }
  | { phase: 'real' }
  | { phase: 'fallback'; reason: MapFallbackReason };

export interface MapProviderOptions {
  focusId?: string | undefined;
  onMarkerClick?: ((id: string) => void) | undefined;
  /** 实际渲染状态变化时回调（含异步的 SDK 就绪 / 鉴权失败降级），供页面同步说明文案。 */
  onStateChange?: ((state: MapRenderState) => void) | undefined;
}

export interface MapProvider {
  readonly providerName: string;
  render(container: HTMLElement, markers: MapMarker[], options?: MapProviderOptions): void;
  destroy(): void;
}

export type MapProviderKind = 'mock' | 'tencent' | 'amap' | 'baidu';

export interface MapProviderFactory {
  (): MapProvider;
}
