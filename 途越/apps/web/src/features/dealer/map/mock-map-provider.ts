import type { MapMarker, MapProvider, MapProviderOptions } from './map-provider';

/**
 * 占位地图（供应商未定前的实现）。
 *
 * 目标不是「像真地图」，而是**用真实思路摆点**：把经纬度线性投影到容器里，
 * 让门店之间的相对方位成立（北京在右上、成都在左、广州在下方）。
 * 换成高德 / 腾讯时，替换的是这一层的绘制，业务页面拿到的仍然是 MapMarker[]。
 */

/** 投影边界取东经 100–125 / 北纬 20–42，正好框住现有门店所在城市。 */
const BOUNDS = { minLng: 100, maxLng: 125, minLat: 20, maxLat: 42 };

/** 两个标记在屏幕上小于这个像素距离就视为同一城市，需要散开，否则会叠成一个点。 */
const CLUSTER_DISTANCE_PX = 34;
/** 同城散开的半径（像素），与容器尺寸无关，换屏不糊成一团。 */
const SPREAD_RADIUS_PX = 32;
/** 投影裁剪边距，避免标记贴边被容器切掉。 */
const EDGE_PADDING = { x: 6, y: 5 };
/** 容器还没完成布局（宽高为 0）时按这个尺寸估算，保证点位仍能算出来。 */
const FALLBACK_SIZE = { width: 560, height: 420 };

interface PlacedMarker {
  marker: MapMarker;
  x: number;
  y: number;
}

interface BoxSize {
  width: number;
  height: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function project(marker: MapMarker): PlacedMarker {
  const rawX = ((marker.longitude - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 100;
  const rawY = ((BOUNDS.maxLat - marker.latitude) / (BOUNDS.maxLat - BOUNDS.minLat)) * 100;
  return {
    marker,
    x: clamp(rawX, EDGE_PADDING.x, 100 - EDGE_PADDING.x),
    y: clamp(rawY, EDGE_PADDING.y, 100 - EDGE_PADDING.y),
  };
}

/** 距离一律换算成像素再比：地图面板高度会随门店数量变化，用百分比比会忽紧忽松。 */
function distanceInPx(a: PlacedMarker, b: PlacedMarker, size: BoxSize): number {
  const dx = ((a.x - b.x) / 100) * size.width;
  const dy = ((a.y - b.y) / 100) * size.height;
  return Math.hypot(dx, dy);
}

/**
 * 同城门店的经纬度往往只差小数点后两位（上海两家只差 0.07 经度），
 * 直接投影会完全重叠。这里按屏幕距离聚成簇，簇内沿圆周均匀散开；
 * 簇内顺序按 id 排序，保证同一份数据每次渲染位置一致，截图与用例才稳定。
 */
function layout(markers: readonly MapMarker[], size: BoxSize): PlacedMarker[] {
  const projected = markers.map(project).sort((a, b) => a.marker.id.localeCompare(b.marker.id));
  const clusters: PlacedMarker[][] = [];

  for (const point of projected) {
    const cluster = clusters.find((group) =>
      group.some((member) => distanceInPx(member, point, size) < CLUSTER_DISTANCE_PX),
    );
    if (cluster) cluster.push(point);
    else clusters.push([point]);
  }

  const radiusX = (SPREAD_RADIUS_PX / size.width) * 100;
  const radiusY = (SPREAD_RADIUS_PX / size.height) * 100;

  return clusters.flatMap((cluster) => {
    if (cluster.length === 1) return cluster;
    return cluster.map((point, index) => {
      const angle = (Math.PI * 2 * index) / cluster.length - Math.PI / 2;
      return {
        marker: point.marker,
        x: clamp(point.x + Math.cos(angle) * radiusX, 2, 98),
        y: clamp(point.y + Math.sin(angle) * radiusY, 2, 98),
      };
    });
  });
}

export class MockMapProvider implements MapProvider {
  readonly providerName = 'mock';
  private root: HTMLElement | null = null;

  render(container: HTMLElement, markers: MapMarker[], options: MapProviderOptions = {}): void {
    this.destroy();

    const root = document.createElement('div');
    root.className = 'mock-map';
    root.dataset.markerCount = String(markers.length);

    const size: BoxSize = {
      width: container.clientWidth || FALLBACK_SIZE.width,
      height: container.clientHeight || FALLBACK_SIZE.height,
    };

    for (const point of layout(markers, size)) {
      const { marker, x, y } = point;
      const longitude = marker.longitude.toFixed(4);
      const latitude = marker.latitude.toFixed(4);

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'mock-map__marker';
      button.dataset.markerId = marker.id;
      button.dataset.longitude = longitude;
      button.dataset.latitude = latitude;
      button.style.left = `${x.toFixed(2)}%`;
      button.style.top = `${y.toFixed(2)}%`;
      // 靠右的点把标签挂到左侧，否则气泡会被容器裁掉
      if (x > 72) button.dataset.side = 'left';
      if (marker.id === options.focusId) button.dataset.focused = 'true';

      // 读屏只念一次门店名 + 方位，坐标留给 data-* 与需求方核对
      button.setAttribute('aria-label', `${marker.name}，东经 ${longitude}，北纬 ${latitude}`);

      const dot = document.createElement('span');
      dot.className = 'mock-map__dot';
      dot.setAttribute('aria-hidden', 'true');

      const label = document.createElement('span');
      label.className = 'mock-map__label';
      label.setAttribute('aria-hidden', 'true');
      label.textContent = marker.name;

      const coord = document.createElement('span');
      coord.className = 'mock-map__coord';
      coord.textContent = `${longitude}, ${latitude}`;

      button.append(dot, label, coord);
      button.addEventListener('click', () => options.onMarkerClick?.(marker.id));
      root.appendChild(button);
    }

    container.appendChild(root);
    this.root = root;
  }

  destroy(): void {
    this.root?.remove();
    this.root = null;
  }
}
