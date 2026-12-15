export type {
  MapFallbackReason,
  MapMarker,
  MapProvider,
  MapProviderKind,
  MapProviderOptions,
  MapRenderState,
} from './map-provider';
export { MockMapProvider } from './mock-map-provider';
export { TencentMapProvider } from './tencent-map-provider';
export { AmapMapProvider } from './amap-provider';

import type { MapProvider, MapProviderKind } from './map-provider';
import { MockMapProvider } from './mock-map-provider';
import { TencentMapProvider } from './tencent-map-provider';
import { AmapMapProvider } from './amap-provider';

/**
 * 供应商切换的唯一入口。业务页面不直接依赖具体实现。
 *
 * - mock：默认实现，无外部请求，测试与未配置 Key 环境使用
 * - tencent / amap：合规真实地图，SDK 不可用或鉴权失败时内部降级 mock
 * - baidu：保留类型占位，按团队排期再接入
 */
export function createMapProvider(kind: MapProviderKind = 'mock'): MapProvider {
  if (kind === 'mock') return new MockMapProvider();
  if (kind === 'tencent') return new TencentMapProvider();
  if (kind === 'amap') return new AmapMapProvider();
  throw new Error(`地图供应商 ${kind} 尚未接入，请先在 map/ 下实现对应适配器`);
}
