<script setup lang="ts">
import type { CarSummary } from '@tuyue/contracts';
import { computed, ref, watch } from 'vue';
import { formatPriceRange } from '../shared/format';
import type { LoadStatus } from '../shared/load-status';

/**
 * 首页品牌 Hero（US-UX-02）。
 *
 * 视觉走「深色品牌区 + 主推车卡片」：图片由热门车型第一名提供，DATA-01 换成实拍图后
 * 直接生效，不需要改这里；图没到位（空串 / 死链 / 接口失败）就退回品牌色块，
 * 不会露出浏览器碎图标，也不会因为等图片把首屏卡成白屏。
 */
const props = defineProps<{
  car: CarSummary | null;
  totalCars: number;
  status: LoadStatus;
}>();

const imageFailed = ref(false);

const showImage = computed(() => Boolean(props.car?.thumbnailUrl) && !imageFailed.value);

// 主推车换人或重新加载时，把上一台的加载失败状态清掉，否则新图也永远不显示
watch(
  () => props.car?.id,
  () => {
    imageFailed.value = false;
  },
);
</script>

<template>
  <section class="hero" aria-labelledby="home-hero-title">
    <div class="hero__content">
      <p class="hero__eyebrow">TUYUE AUTO · 途越汽车</p>
      <h1 id="home-hero-title" class="hero__title">
        为每一段旅程<br />
        选对那台车
      </h1>
      <p class="hero__lead">
        燃油、混动、纯电全系在售车型一次看全，参数逐项对比。也可以把预算和用车场景交给
        AI，拿到一条条讲得清理由的推荐。
      </p>

      <div class="hero__actions">
        <RouterLink to="/cars" class="hero__cta hero__cta--primary">
          浏览全部车型
          <span aria-hidden="true">→</span>
        </RouterLink>
        <RouterLink to="/ai" class="hero__cta hero__cta--ghost">让 AI 帮我选</RouterLink>
      </div>

      <ul class="hero__facts">
        <li v-if="totalCars > 0">
          <strong>{{ totalCars }}</strong>
          <span>台在售车型</span>
        </li>
        <li>
          <strong>3</strong>
          <span>种动力形式</span>
        </li>
        <li>
          <strong>4</strong>
          <span>台并排对比</span>
        </li>
      </ul>
    </div>

    <div class="hero__visual">
      <RouterLink
        v-if="car"
        :to="`/cars/${car.id}`"
        class="hero__card"
        :aria-label="`查看热门车型 ${car.name} 的详情`"
      >
        <img
          v-if="showImage"
          :src="car.thumbnailUrl"
          :alt="`${car.name} 车型外观`"
          class="hero__image"
          @error="imageFailed = true"
        />
        <span v-else class="hero__image hero__image--fallback" aria-hidden="true">
          {{ car.series }}
        </span>
        <span class="hero__card-body">
          <span class="hero__card-kicker">热门车型 TOP1</span>
          <span class="hero__card-name">{{ car.name }}</span>
          <span class="hero__card-price">
            {{ formatPriceRange(car.priceMinCents, car.priceMaxCents) }}
          </span>
        </span>
      </RouterLink>

      <!-- 加载中 / 无车可推：保留同尺寸占位，避免下方内容先渲染再被顶下去 -->
      <div v-else class="hero__card hero__card--empty" :data-status="status" aria-hidden="true">
        <span class="hero__image hero__image--placeholder" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: clamp(24px, 5vw, 56px);
  align-items: center;
  padding: clamp(28px, 4.6vw, 56px);
  overflow: hidden;
  border-radius: calc(var(--radius-lg) + 8px);
  background:
    radial-gradient(120% 130% at 88% 6%, rgb(89 211 196 / 20%), transparent 58%),
    radial-gradient(90% 120% at 4% 100%, rgb(36 87 167 / 52%), transparent 62%),
    linear-gradient(
      135deg,
      var(--color-hero-900) 0%,
      var(--color-hero-800) 54%,
      var(--color-hero-700) 100%
    );
  color: var(--color-ink-inverse);
  box-shadow: var(--shadow-lg);
}

.hero__eyebrow {
  margin: 0 0 var(--space-3);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.2em;
  color: rgb(89 211 196 / 92%);
}

.hero__title {
  margin: 0 0 var(--space-4);
  font-size: clamp(2rem, 4.2vw, 3rem);
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.18;
  color: var(--color-ink-inverse);
}

.hero__lead {
  max-width: 44ch;
  margin: 0 0 var(--space-6);
  font-size: clamp(0.95rem, 1.4vw, 1.05rem);
  line-height: 1.75;
  color: rgb(255 255 255 / 74%);
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.hero__cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: 46px;
  padding: 0 var(--space-5);
  border-radius: var(--radius-pill);
  font-size: var(--text-md);
  font-weight: 600;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    background 0.18s ease;
}

.hero__cta--primary {
  background: var(--color-neutral-0);
  color: var(--color-brand-strong);
  box-shadow: var(--shadow-md);
}

.hero__cta--primary:hover {
  transform: translateY(-1px);
  box-shadow: var(--shadow-lg);
  color: var(--color-brand-strong);
}

.hero__cta--ghost {
  border: 1px solid rgb(255 255 255 / 38%);
  color: var(--color-ink-inverse);
}

.hero__cta--ghost:hover {
  background: rgb(255 255 255 / 10%);
  color: var(--color-ink-inverse);
}

/* 三条硬指标放在 CTA 下方，替代「服务状态：ok」这类调试信息 */
.hero__facts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-6);
  margin: var(--space-6) 0 0;
  padding: var(--space-4) 0 0;
  border-top: 1px solid rgb(255 255 255 / 14%);
  list-style: none;
}

.hero__facts li {
  display: grid;
  gap: 2px;
}

.hero__facts strong {
  font-size: var(--text-xl);
  font-weight: 700;
  line-height: 1.1;
  color: var(--color-ink-inverse);
}

.hero__facts span {
  font-size: var(--text-xs);
  color: rgb(255 255 255 / 62%);
}

.hero__visual {
  position: relative;
}

.hero__card {
  position: relative;
  display: block;
  overflow: hidden;
  border-radius: var(--radius-lg);
  background: rgb(255 255 255 / 8%);
  box-shadow: var(--shadow-hero);
  transition:
    transform 0.24s ease,
    box-shadow 0.24s ease;
}

.hero__card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hero);
}

.hero__image {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
}

.hero__image--fallback {
  display: grid;
  place-items: center;
  background: linear-gradient(140deg, var(--color-hero-700) 0%, var(--color-brand-600) 100%);
  font-size: var(--text-md);
  font-weight: 600;
  letter-spacing: 0.18em;
  color: rgb(255 255 255 / 70%);
}

.hero__image--placeholder {
  background:
    radial-gradient(80% 80% at 30% 20%, rgb(89 211 196 / 18%), transparent 60%),
    linear-gradient(140deg, var(--color-hero-800) 0%, var(--color-hero-700) 100%);
  animation: hero-pulse 1.6s ease-in-out infinite;
}

.hero__card-body {
  position: absolute;
  inset: auto var(--space-3) var(--space-3) var(--space-3);
  display: grid;
  gap: 2px;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background: rgb(9 17 29 / 66%);
  backdrop-filter: blur(10px);
}

.hero__card-kicker {
  font-size: var(--text-2xs);
  font-weight: 600;
  letter-spacing: 0.16em;
  color: rgb(89 211 196 / 95%);
}

.hero__card-name {
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--color-ink-inverse);
}

.hero__card-price {
  font-size: var(--text-sm);
  color: rgb(255 255 255 / 74%);
}

@keyframes hero-pulse {
  0%,
  100% {
    opacity: 0.6;
  }

  50% {
    opacity: 1;
  }
}

@media (max-width: 980px) {
  .hero {
    grid-template-columns: minmax(0, 1fr);
  }

  .hero__lead {
    max-width: none;
  }

  .hero__visual {
    max-width: 520px;
  }
}

@media (max-width: 640px) {
  .hero {
    padding: var(--space-5) var(--space-4) var(--space-6);
    border-radius: var(--radius-lg);
  }

  .hero__actions {
    flex-direction: column;
    align-items: stretch;
  }

  .hero__facts {
    gap: var(--space-4);
    justify-content: space-between;
  }

  .hero__facts strong {
    font-size: var(--text-lg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero__cta,
  .hero__card {
    transition: none;
  }

  .hero__image--placeholder {
    animation: none;
  }
}
</style>
