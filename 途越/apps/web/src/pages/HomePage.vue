<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { TrackEventName, track } from '../analytics/track';
import HomeBanner from '../components/HomeBanner.vue';
import HomeHero from '../components/HomeHero.vue';
import HomeHighlights from '../components/HomeHighlights.vue';
import HomePopularCars from '../components/HomePopularCars.vue';
import { useHomeStore } from '../features/home/home.store';

/**
 * 首页（US-UX-02 改版）。
 *
 * 四段结构：品牌 Hero → 热门车型 → 核心卖点 → 品牌活动轮播。
 * 热门的三种状态（骨架 / 失败重试 / 暂无在售）都在组件内处理，页面只做编排；
 * 原来那行「服务状态：ok」是联调期的调试信息，首页对访客不该展示，已移除。
 */
const home = useHomeStore();

/**
 * 「品牌活动」一段是官网首页通向活动列表的固定入口，**始终渲染**，不能因为运营没配
 * 轮播就整段消失（e2e `activity-groups.spec.ts` 的「首页入口可跳转活动列表」守着这条路径）。
 * 轮播没数据或加载失败时，只把中间那块换成一句说明，不留空白。
 */
const banners = ref<{ count: number; status: 'loading' | 'ready' | 'error' }>({
  count: 0,
  status: 'loading',
});

function onBannerChange(state: { count: number; status: 'loading' | 'ready' | 'error' }): void {
  banners.value = state;
}

onMounted(() => {
  void home.loadPopular();
});

void track(TrackEventName.PAGE_VIEW, { page: 'home' });
</script>

<template>
  <div class="home">
    <HomeHero :car="home.heroCar" :total-cars="home.publishedCount" :status="home.status" />

    <HomePopularCars
      :cars="home.popularCars"
      :status="home.status"
      :error-message="home.errorMessage"
      @retry="home.loadPopular()"
    />

    <HomeHighlights />

    <section class="home__section" aria-labelledby="home-activities-title">
      <header class="home__section-head">
        <div>
          <p class="eyebrow">WHAT'S ON</p>
          <h2 id="home-activities-title">品牌活动</h2>
        </div>
        <RouterLink to="/activities" class="home__more">
          查看近期品牌活动
          <span aria-hidden="true">→</span>
        </RouterLink>
      </header>

      <HomeBanner
        v-if="banners.status === 'loading' || banners.count > 0"
        @change="onBannerChange"
      />
      <p v-else-if="banners.status === 'error'" class="home__activities-note">
        活动信息暂时没加载出来，可以
        <RouterLink to="/activities">直接去活动页</RouterLink>
        看看。
      </p>
      <p v-else class="home__activities-note">近期暂无活动预告，新车上市与试驾活动会在这里更新。</p>
    </section>
  </div>
</template>

<style scoped>
.home {
  display: grid;
  gap: clamp(40px, 6vw, 64px);
}

.home__section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}

.home__section-head .eyebrow {
  margin: 0 0 var(--space-1);
  font-size: 12px;
  font-weight: 600;
}

.home__section-head h2 {
  margin: 0;
  font-size: clamp(1.35rem, 2.4vw, 1.75rem);
}

.home__more {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding-bottom: 2px;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
}

/* 轮播缺席时的兜底说明，撑住这一段的高度，避免标题下面直接空一截。 */
.home__activities-note {
  margin: 0;
  padding: var(--space-5) var(--space-4);
  border: 1px dashed var(--color-line);
  border-radius: var(--radius-lg);
  color: var(--color-ink-muted);
  font-size: 14px;
}
</style>
