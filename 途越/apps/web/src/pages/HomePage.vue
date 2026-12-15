<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { TrackEventName, track } from '../analytics/track';
import HomeBanner from '../components/HomeBanner.vue';
import HomeHero from '../components/HomeHero.vue';
import HomeHighlights from '../components/HomeHighlights.vue';
import HomePopularCars from '../components/HomePopularCars.vue';
import { useHomeStore } from '../features/home/home.store';

/**
 * 首页（US-UX-02 改版）——「旗舰展厅」视觉世界。
 *
 * 四段结构：品牌 Hero → 热门车型 → 核心卖点 → 品牌活动轮播。
 */
const home = useHomeStore();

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
        <h2 id="home-activities-title">品牌活动</h2>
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
  gap: clamp(var(--space-7), 6vw, var(--space-8));
}

.home__section-head {
  display: flex;
  gap: var(--space-4);
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-5);
}

.home__section-head h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(var(--text-xl), 2.8vw, var(--text-2xl));
}

.home__more {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  justify-content: center;
  height: 40px;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-ink);
  white-space: nowrap;
  transition:
    border-color var(--duration-fast) var(--ease-standard),
    box-shadow var(--duration-fast) var(--ease-standard);
}

.home__more span {
  color: var(--color-accent);
}

.home__more:hover {
  border-color: var(--color-ink);
  box-shadow: var(--shadow-md);
  color: var(--color-ink);
}

/* 轮播缺席时的兜底说明，撑住这一段的高度，避免标题下面直接空一截。 */
.home__activities-note {
  margin: 0;
  padding: var(--space-5);
  border: 1px dashed var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-ink-muted);
  font-size: var(--text-sm);
}

.home__activities-note a {
  font-weight: var(--weight-semibold);
  color: var(--color-accent-strong);
  text-decoration: underline;
  text-underline-offset: 4px;
}

@media (max-width: 640px) {
  .home__section-head {
    align-items: flex-start;
    flex-direction: column;
    gap: var(--space-3);
  }
}
</style>
