<script setup lang="ts">
import type { CarSummary } from '@tuyue/contracts';
import { AppCard, AppTag } from '@tuyue/ui';
import { ref } from 'vue';
import CompareToggle from '../features/compare/CompareToggle.vue';
import { energyLabel } from '../features/car/car-labels';
import { formatPriceRange } from '../shared/format';

/**
 * 车型卡片（US-CAR-01 + US-UX-03）——「旗舰展厅」视觉世界。
 *
 * 白色圆角展板：16:10 棚拍图、胶囊标签、无衬线车名与粗体数字价格。
 * 图片失败退回深色舞台 + 系列名，不露碎图标。
 * `.car-card__price` / `h2` / `查看车型详情` 被 e2e 断言，勿改结构。
 */
withDefaults(defineProps<{ car: CarSummary; tag?: 'article' | 'li' }>(), {
  tag: 'article',
});

const imageFailed = ref(false);
</script>

<template>
  <AppCard class="car-card" variant="interactive" padding="none" :tag="tag" :data-car-id="car.id">
    <template #media>
      <RouterLink
        :to="`/cars/${car.id}`"
        class="car-card__media"
        :aria-label="`查看 ${car.name} 的车型详情`"
        tabindex="-1"
      >
        <img
          v-if="car.thumbnailUrl && !imageFailed"
          :src="car.thumbnailUrl"
          :alt="`${car.name} 车型外观`"
          loading="lazy"
          class="car-card__image"
          @error="imageFailed = true"
        />
        <span v-else class="car-card__image car-card__image--fallback" aria-hidden="true">
          <span class="car-card__image-text">{{ car.series }}</span>
        </span>
        <AppTag class="car-card__energy" tone="brand" variant="soft" size="sm">
          {{ energyLabel(car.energyType) }}
        </AppTag>
        <AppTag
          v-if="car.recommended"
          class="car-card__recommend"
          tone="accent"
          variant="solid"
          size="sm"
        >
          推荐
        </AppTag>
      </RouterLink>
    </template>

    <div class="car-card__body">
      <p class="car-card__series">{{ car.series }}</p>
      <h2 class="car-card__name">{{ car.name }}</h2>
      <p class="car-card__tagline">{{ car.tagline }}</p>
      <p class="car-card__price">{{ formatPriceRange(car.priceMinCents, car.priceMaxCents) }}</p>

      <div class="car-card__actions">
        <RouterLink :to="`/cars/${car.id}`" class="car-card__link">查看车型详情</RouterLink>
        <CompareToggle :car="car" />
      </div>
    </div>
  </AppCard>
</template>

<style scoped>
.car-card__media {
  position: relative;
  display: block;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--color-hero-900);
}

.car-card__image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--duration-slow) var(--ease-standard);
}

.car-card:hover .car-card__image {
  transform: scale(1.045);
}

.car-card__image--fallback {
  display: grid;
  place-items: center;
  background: var(--color-hero-900);
}

.car-card__image-text {
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  color: var(--color-neutral-300);
}

.car-card__energy {
  position: absolute;
  top: var(--space-3);
  left: var(--space-3);
}

.car-card__recommend {
  position: absolute;
  top: var(--space-3);
  right: var(--space-3);
}

.car-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-5);
}

.car-card__series {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--color-ink-muted);
}

.car-card__name {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  color: var(--color-ink);
}

.car-card__tagline {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  font-size: var(--text-sm);
  color: var(--color-ink-muted);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.car-card__price {
  margin: var(--space-2) 0 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  font-variant-numeric: tabular-nums;
  color: var(--color-ink);
}

.car-card__actions {
  display: flex;
  gap: var(--space-3);
  align-items: center;
  justify-content: space-between;
  margin-top: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-line-soft);
}

.car-card__link {
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-ink);
  text-decoration: underline;
  text-decoration-color: var(--color-line);
  text-underline-offset: 4px;
}

.car-card__link:hover {
  color: var(--color-accent-strong);
  text-decoration-color: var(--color-accent);
}

@media (max-width: 640px) {
  .car-card__media {
    aspect-ratio: 16 / 9;
  }

  .car-card__body {
    padding: var(--space-4);
  }
}

@media (prefers-reduced-motion: reduce) {
  .car-card:hover .car-card__image {
    transform: none;
  }
}
</style>
