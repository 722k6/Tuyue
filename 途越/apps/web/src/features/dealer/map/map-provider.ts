export interface MapMarker {
  id: string;
  name: string;
  longitude: number;
  latitude: number;
  /** 一键导航目标高德 URI；由 store 按坐标生成，Mock 与真实地图共用。 */
  navigationUrl?: string | undefined;
}

export interface MapProviderOptions {
  focusId?: string | undefined;
  onMarkerClick?: ((id: string) => void) | undefined;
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
