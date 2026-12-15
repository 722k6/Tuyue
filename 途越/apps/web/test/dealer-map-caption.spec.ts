import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import DealerMapCaption from '../src/features/dealer/DealerMapCaption.vue';
import type { MapRenderState } from '../src/features/dealer/map';

/**
 * 地图说明文案（Issue #71）：文案必须跟随实际渲染状态，
 * 示意地图（加载中 / SDK 失败 / 鉴权失败）绝不能声称「已接入腾讯地图」。
 */
function mountCaption(
  providerKind: 'mock' | 'tencent' | 'amap',
  state: MapRenderState,
  markerCount = 6,
) {
  return mount(DealerMapCaption, { props: { providerKind, state, markerCount } });
}

describe('DealerMapCaption 地图说明文案', () => {
  it('默认 mock 模式：说明按经纬度投影并可切换真实地图', () => {
    const wrapper = mountCaption('mock', { phase: 'loading' }, 6);
    const caption = wrapper.find('[data-testid="map-caption"]');

    expect(caption.attributes('data-map-phase')).toBe('mock');
    expect(caption.text()).toContain('6 个标记按经纬度投影');
    expect(caption.text()).toContain('VITE_MAP_PROVIDER=tencent');
    expect(caption.text()).not.toContain('已接入腾讯地图');
  });

  it('tencent 加载中：先说明正在加载、当前为示意地图，不提前声称已接入', () => {
    const wrapper = mountCaption('tencent', { phase: 'loading' }, 6);
    const caption = wrapper.find('[data-testid="map-caption"]');

    expect(caption.attributes('data-map-phase')).toBe('loading');
    expect(caption.text()).toContain('正在加载腾讯地图');
    expect(caption.text()).toContain('当前先显示示意地图');
    expect(caption.text()).not.toContain('已接入腾讯地图');
  });

  it('tencent 真实地图已创建、鉴权校验中：不提前声称已接入', () => {
    const wrapper = mountCaption('tencent', { phase: 'verifying' }, 6);
    const caption = wrapper.find('[data-testid="map-caption"]');

    expect(caption.attributes('data-map-phase')).toBe('verifying');
    expect(caption.text()).toContain('正在校验服务授权');
    expect(caption.text()).not.toContain('已接入腾讯地图');
  });

  it('tencent 真实地图就绪：显示已接入腾讯地图与门店数量', () => {
    const wrapper = mountCaption('tencent', { phase: 'real' }, 6);
    const caption = wrapper.find('[data-testid="map-caption"]');

    expect(caption.attributes('data-map-phase')).toBe('real');
    expect(caption.text()).toContain('已接入腾讯地图（国内合规图源）');
    expect(caption.text()).toContain('6 家门店按真实经纬度定位');
  });

  it.each([
    ['sdk-error', '真实地图未加载成功'],
    ['timeout', '真实地图未加载成功'],
    ['non-compliant', '真实地图未加载成功'],
    ['auth', '腾讯地图鉴权失败'],
  ] as const)('tencent 降级（%s）：如实说明当前为示意地图，不出现「已接入」', (reason, keyword) => {
    const wrapper = mountCaption('tencent', { phase: 'fallback', reason }, 6);
    const caption = wrapper.find('[data-testid="map-caption"]');

    expect(caption.attributes('data-map-phase')).toBe('fallback');
    expect(caption.attributes('data-fallback-reason')).toBe(reason);
    expect(caption.text()).toContain(keyword);
    expect(caption.text()).toContain('当前为示意地图');
    expect(caption.text()).toContain('真实地图未加载成功');
    expect(caption.text()).not.toContain('已接入腾讯地图');
    expect(caption.classes()).toContain('dealer-map-caption--notice');
  });

  it('降级时标记数量仍随筛选结果更新', () => {
    const wrapper = mountCaption('tencent', { phase: 'fallback', reason: 'auth' }, 2);

    expect(wrapper.find('[data-testid="map-caption"]').text()).toContain('2 个标记按经纬度投影');
  });

  it('amap 真实地图就绪：显示已接入高德地图与门店数量', () => {
    const wrapper = mountCaption('amap', { phase: 'real' }, 6);
    const caption = wrapper.find('[data-testid="map-caption"]');

    expect(caption.attributes('data-map-phase')).toBe('real');
    expect(caption.text()).toContain('已接入高德地图（国内合规图源）');
    expect(caption.text()).toContain('6 家门店按真实经纬度定位');
    expect(caption.text()).not.toContain('腾讯地图');
  });

  it('amap 鉴权失败：如实说明高德地图鉴权失败，不出现「已接入」', () => {
    const wrapper = mountCaption('amap', { phase: 'fallback', reason: 'auth' }, 6);
    const caption = wrapper.find('[data-testid="map-caption"]');

    expect(caption.attributes('data-map-phase')).toBe('fallback');
    expect(caption.text()).toContain('高德地图鉴权失败');
    expect(caption.text()).toContain('当前为示意地图');
    expect(caption.text()).not.toContain('已接入高德地图');
  });
});
