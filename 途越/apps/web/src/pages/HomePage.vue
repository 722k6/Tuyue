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

/** 轮播是运营配置项，一条都没配时整段「品牌活动」不出现，避免空标题占位。 */
const bannerCount = ref(0);
const bannerSettled = ref(false);

function onBannerCount(count: number): void {
  bannerCount.value = count;
  bannerSettled.value = true;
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

    <section
      v-if="!bannerSettled || bannerCount > 0"
      class="home__section"
      aria-labelledby="home-activities-title"
    >
      <header class="home__section-head">
        <div>
          <p class="eyebrow">WHAT'S ON</p>
          <h2 id="home-activities-title">品牌活动</h2>
        </div>
        <RouterLink to="/activities" class="home__more">
          全部活动
          <span aria-hidden="true">→</span>
        </RouterLink>
      </header>
      <HomeBanner @update:count="onBannerCount" />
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
</style>
