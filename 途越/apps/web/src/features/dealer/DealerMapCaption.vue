<script setup lang="ts">
import { computed } from 'vue';
import type { MapProviderKind, MapRenderState } from './map';

/**
 * 地图说明文案（Issue #71）：按「实际渲染出什么」写，而不是按配置写。
 * 只有真实地图容器确实就绪（phase=real）才显示「已接入xx地图」；
 * 加载中 / SDK 失败 / 超时 / 鉴权失败一律如实说明当前是示意地图及原因。
 */
const props = defineProps<{
  providerKind: Extract<MapProviderKind, 'mock' | 'tencent' | 'amap'>;
  state: MapRenderState;
  markerCount: number;
}>();

const phase = computed(() => (props.providerKind === 'mock' ? 'mock' : props.state.phase));

const providerName = computed(() => (props.providerKind === 'amap' ? '高德地图' : '腾讯地图'));

const fallbackReason = computed(() => {
  if (props.providerKind === 'mock' || props.state.phase !== 'fallback') return null;
  return props.state.reason;
});
</script>

<template>
  <p
    class="dealer-map-caption"
    :class="{ 'dealer-map-caption--notice': fallbackReason !== null }"
    data-testid="map-caption"
    :data-map-phase="phase"
    :data-fallback-reason="fallbackReason ?? undefined"
    aria-live="polite"
  >
    <template v-if="phase === 'mock'">
      {{ markerCount }} 个标记按经纬度投影，点击圆点可与右侧门店联动。配置 VITE_MAP_PROVIDER=tencent
      可切换真实地图。
    </template>
    <template v-else-if="phase === 'real'">
      已接入{{ providerName }}（国内合规图源），{{ markerCount }}
      家门店按真实经纬度定位，点击门店可一键导航。
    </template>
    <template v-else-if="phase === 'loading'">
      正在加载{{ providerName }}，当前先显示示意地图；真实底图就绪后自动切换。
    </template>
    <template v-else-if="phase === 'verifying'">
      {{ providerName }}脚本已加载，正在校验服务授权；校验通过后显示真实底图与定位。
    </template>
    <template v-else-if="fallbackReason === 'auth'">
      {{ providerName }}鉴权失败，真实地图未加载成功，当前为示意地图：{{ markerCount }}
      个标记按经纬度投影，点击标记仍可与右侧门店联动。
    </template>
    <template v-else>
      真实地图未加载成功，当前为示意地图：{{ markerCount }}
      个标记按经纬度投影，点击标记仍可与右侧门店联动。
    </template>
  </p>
</template>

<style scoped>
.dealer-map-caption {
  margin: 0;
  color: var(--color-ink-muted);
  font-size: var(--text-xs);
}

/* 降级说明需要被看见：用提示条样式，避免访客把示意地图当成真实底图 */
.dealer-map-caption--notice {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-warning-line);
  border-radius: var(--radius-md);
  background: var(--color-warning-soft);
  color: var(--color-ink-soft);
  line-height: 1.6;
}

@media (max-width: 760px) {
  .dealer-map-caption {
    font-size: var(--text-xs);
    line-height: 1.5;
  }
}
</style>
