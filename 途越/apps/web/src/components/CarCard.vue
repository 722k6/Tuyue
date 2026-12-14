<script setup lang="ts">
import type { CarSummary } from '@tuyue/contracts';
import { AppCard, AppTag } from '@tuyue/ui';
import { ref } from 'vue';
import CompareToggle from '../features/compare/CompareToggle.vue';
import { energyLabel } from '../features/car/car-labels';
import { formatPriceRange } from '../shared/format';

/**
 * 车型卡片（US-CAR-01 + US-UX-03）。
 *
 * 接入 UX-01 设计系统：卡片用 AppCard、能源与推荐徽章用 AppTag。
 * 图片走 `@error` 兜底：CMS 刚建、图还没传的车型，`thumbnailUrl` 是空串或死链。
 * 直接露出浏览器的碎图标比没有图更糟，所以失败后退回一块带系列名的色块。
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
          tone="brand"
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
  background: var(--color-surface-muted);
}

.car-card__image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.car-card__image--fallback {
  display: grid;
  place-items: center;
  background:
    radial-gradient(
      circle at 22% 18%,
      color-mix(in srgb, var(--color-accent) 45%, transparent),
      transparent 58%
    ),
    linear-gradient(135deg, var(--color-brand-800) 0%, var(--color-brand-600) 100%);
}

.car-card__image-text {
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  letter-spacing: 0.16em;
  color: color-mix(in srgb, var(--color-ink-inverse) 78%, transparent);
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
  padding: var(--space-4);
}

.car-card__series {
  margin: 0;
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-wide);
  color: var(--color-ink-muted);
}

.car-card__name {
  margin: 0;
  font-size: var(--text-lg);
}

.car-card__tagline {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--color-ink-muted);
  /* 卖点长短不一，压到两行保持卡片等高 */
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.car-card__price {
  margin: var(--space-2) 0 0;
  font-size: var(--text-md);
  font-weight: var(--weight-bold);
  color: var(--color-ink);
}

.car-card__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-top: var(--space-4);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-line-soft);
}

.car-card__link {
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
}

@media (max-width: 640px) {
  .car-card__media {
    aspect-ratio: 16 / 9;
  }
}
</style>
