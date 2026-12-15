<script setup lang="ts">
import type { CarSummary } from '@tuyue/contracts';
import { computed, ref, watch } from 'vue';
import { formatPriceRange } from '../shared/format';
import type { LoadStatus } from '../shared/load-status';

/**
 * 首页品牌 Hero（US-UX-02）——「旗舰展厅」视觉世界。
 *
 * 一块深色碳纤舞台：左侧品牌主张与罗索红主 CTA，右侧浮一张白色文字的
 * 热门车型展签（实拍图 + 价格 + 前往详情的圆形箭头）。
 * 图片由热门车型第一名提供，空串 / 死链 / 接口失败退回深色占位。
 */
const props = defineProps<{
  car: CarSummary | null;
  totalCars: number;
  status: LoadStatus;
}>();

const imageFailed = ref(false);

const showImage = computed(() => Boolean(props.car?.thumbnailUrl) && !imageFailed.value);

watch(
  () => props.car?.id,
  () => {
    imageFailed.value = false;
  },
);
</script>

<template>
  <section class="hero" aria-labelledby="home-hero-title">
    <div class="hero__body">
      <div class="hero__content">
        <h1 id="home-hero-title" class="hero__title">
          为每一段旅程<br /><span class="hero__title-accent">选对那台车</span>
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
          <span class="hero__card-media">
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
            <span class="hero__card-label">热门车型 TOP1</span>
          </span>
          <span class="hero__card-body">
            <span class="hero__card-text">
              <span class="hero__card-series">{{ car.series }}</span>
              <span class="hero__card-name">{{ car.name }}</span>
              <span class="hero__card-price">
                {{ formatPriceRange(car.priceMinCents, car.priceMaxCents) }}
              </span>
            </span>
            <span class="hero__card-go" aria-hidden="true">→</span>
          </span>
        </RouterLink>

        <!-- 加载中 / 无车可推：保留同尺寸占位，避免下方内容先渲染再被顶下去 -->
        <div v-else class="hero__card hero__card--empty" :data-status="status" aria-hidden="true">
          <span class="hero__image hero__image--placeholder" />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  overflow: hidden;
  border-radius: var(--radius-xl);
  background: var(--color-hero-900);
  box-shadow: var(--shadow-hero);
  color: var(--color-ink-inverse);
}

.hero__body {
  display: grid;
  grid-template-columns: minmax(0, 1.04fr) minmax(0, 0.96fr);
}

.hero__content {
  display: flex;
  flex-direction: column;
  padding: clamp(var(--space-6), 4.2vw, var(--space-8));
}

.hero__title {
  margin: 0 0 var(--space-4);
  font-family: var(--font-display);
  font-size: clamp(var(--text-2xl), 4.4vw, var(--text-4xl));
  font-weight: var(--weight-extrabold);
  line-height: var(--leading-tight);
  letter-spacing: var(--tracking-tight);
  color: var(--color-ink-inverse);
}

.hero__title-accent {
  color: var(--color-accent-300);
}

.hero__lead {
  max-width: 32em;
  margin: 0 0 var(--space-6);
  font-size: var(--text-md);
  line-height: var(--leading-normal);
  color: var(--color-neutral-300);
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.hero__cta {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0 var(--space-6);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  font-size: var(--text-base);
  font-weight: var(--weight-semibold);
  transition:
    background-color var(--duration-fast) var(--ease-standard),
    border-color var(--duration-fast) var(--ease-standard),
    color var(--duration-fast) var(--ease-standard),
    transform var(--duration-fast) var(--ease-standard);
}

.hero__cta:hover {
  transform: translateY(-1px);
}

.hero__cta--primary {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-ink-inverse);
}

.hero__cta--primary:hover {
  border-color: var(--color-accent-strong);
  background: var(--color-accent-strong);
  color: var(--color-ink-inverse);
}

.hero__cta--ghost {
  border-color: color-mix(in srgb, var(--color-ink-inverse) 26%, transparent);
  background: transparent;
  color: var(--color-ink-inverse);
}

.hero__cta--ghost:hover {
  border-color: var(--color-ink-inverse);
  background: color-mix(in srgb, var(--color-ink-inverse) 10%, transparent);
  color: var(--color-ink-inverse);
}

.hero__facts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4) var(--space-7);
  margin: var(--space-7) 0 0;
  padding: var(--space-5) 0 0;
  border-top: 1px solid color-mix(in srgb, var(--color-ink-inverse) 12%, transparent);
  list-style: none;
}

.hero__facts li {
  display: grid;
  gap: var(--space-1);
}

.hero__facts strong {
  font-family: var(--font-display);
  font-size: var(--text-2xl);
  font-weight: var(--weight-bold);
  font-variant-numeric: tabular-nums;
  line-height: 1;
  color: var(--color-ink-inverse);
}

.hero__facts span {
  font-size: var(--text-xs);
  color: var(--color-neutral-400);
}

.hero__visual {
  display: flex;
  padding: clamp(var(--space-4), 2.6vw, var(--space-5));
  border-left: 1px solid color-mix(in srgb, var(--color-ink-inverse) 8%, transparent);
  background: var(--color-hero-800);
}

.hero__card {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-4);
  border: 1px solid color-mix(in srgb, var(--color-ink-inverse) 10%, transparent);
  border-radius: var(--radius-lg);
  background: var(--color-hero-700);
  color: var(--color-ink-inverse);
  transition:
    border-color var(--duration-base) var(--ease-standard),
    transform var(--duration-base) var(--ease-standard);
}

.hero__card:hover {
  border-color: color-mix(in srgb, var(--color-accent-300) 55%, transparent);
  color: var(--color-ink-inverse);
  transform: translateY(-2px);
}

.hero__card--empty {
  flex: 1;
  justify-content: center;
}

.hero__card-media {
  position: relative;
  display: block;
  overflow: hidden;
  border-radius: var(--radius-md);
  background: var(--color-hero-900);
}

.hero__image {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
  transition: transform var(--duration-slow) var(--ease-standard);
}

.hero__card:hover .hero__image {
  transform: scale(1.04);
}

.hero__image--fallback {
  display: grid;
  place-items: center;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  color: var(--color-neutral-300);
  background: var(--color-hero-900);
}

.hero__image--placeholder {
  background: var(--color-hero-800);
  animation: hero-pulse 1.6s ease-in-out infinite;
}

.hero__card-label {
  position: absolute;
  top: var(--space-3);
  left: var(--space-3);
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-pill);
  background: var(--color-accent);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  line-height: 1.5;
  color: var(--color-ink-inverse);
}

.hero__card-body {
  display: flex;
  gap: var(--space-3);
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--space-1) var(--space-1);
}

.hero__card-text {
  display: grid;
  gap: var(--space-1);
}

.hero__card-series {
  font-size: var(--text-xs);
  color: var(--color-neutral-400);
}

.hero__card-name {
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  color: var(--color-ink-inverse);
}

.hero__card-price {
  font-family: var(--font-display);
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  font-variant-numeric: tabular-nums;
  color: var(--color-gold-bright);
}

.hero__card-go {
  display: grid;
  flex: none;
  place-items: center;
  width: 42px;
  height: 42px;
  border: 1px solid color-mix(in srgb, var(--color-ink-inverse) 22%, transparent);
  border-radius: 50%;
  font-size: var(--text-lg);
  line-height: 1;
  color: var(--color-ink-inverse);
  transition:
    background-color var(--duration-fast) var(--ease-standard),
    border-color var(--duration-fast) var(--ease-standard);
}

.hero__card:hover .hero__card-go {
  border-color: var(--color-accent);
  background: var(--color-accent);
}

@keyframes hero-pulse {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.55;
  }
}

@media (max-width: 900px) {
  .hero__body {
    grid-template-columns: minmax(0, 1fr);
  }

  .hero__visual {
    border-top: 1px solid color-mix(in srgb, var(--color-ink-inverse) 8%, transparent);
    border-left: 0;
  }
}

@media (max-width: 640px) {
  .hero {
    border-radius: var(--radius-lg);
  }

  .hero__facts {
    gap: var(--space-4) var(--space-5);
  }

  .hero__cta {
    flex: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero__cta:hover,
  .hero__card:hover {
    transform: none;
  }

  .hero__card:hover .hero__image {
    transform: none;
  }
}
</style>
