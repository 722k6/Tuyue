<script setup lang="ts">
import type { HomeBanner } from '@tuyue/contracts';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { resolveAssetUrl } from '../api';
import { fetchHomeBanners } from '../features/activity/activity.api';

const items = ref<HomeBanner[]>([]);
const active = ref(0);
const status = ref<'loading' | 'ready' | 'error'>('loading');
let timer: ReturnType<typeof globalThis.setInterval> | undefined;

/**
 * 把「有没有轮播、加载成没成」告诉首页（US-UX-02）。
 */
const emit = defineEmits<{
  change: [{ count: number; status: 'loading' | 'ready' | 'error' }];
}>();

const current = computed(() => items.value[active.value]);
const isExternal = computed(() => current.value?.link.startsWith('https://'));

function select(index: number): void {
  active.value = index;
}

function next(): void {
  if (items.value.length > 1) active.value = (active.value + 1) % items.value.length;
}

function previous(): void {
  if (items.value.length > 1) {
    active.value = (active.value - 1 + items.value.length) % items.value.length;
  }
}

onMounted(async () => {
  try {
    items.value = await fetchHomeBanners();
    status.value = 'ready';
    emit('change', { count: items.value.length, status: 'ready' });
    timer = globalThis.setInterval(next, 5_000);
  } catch {
    status.value = 'error';
    emit('change', { count: 0, status: 'error' });
  }
});

onBeforeUnmount(() => {
  if (timer) globalThis.clearInterval(timer);
});
</script>

<template>
  <section v-if="current" class="home-banner" aria-label="首页活动轮播">
    <a
      v-if="isExternal"
      class="home-banner__slide"
      :href="current.link"
      target="_blank"
      rel="noopener noreferrer"
    >
      <img :src="resolveAssetUrl(current.imageUrl)" :alt="current.name" />
      <span>{{ current.name }}</span>
    </a>
    <RouterLink v-else class="home-banner__slide" :to="current.link">
      <img :src="resolveAssetUrl(current.imageUrl)" :alt="current.name" />
      <span>{{ current.name }}</span>
    </RouterLink>

    <template v-if="items.length > 1">
      <button
        class="home-banner__arrow home-banner__arrow--left"
        type="button"
        aria-label="上一张"
        @click="previous"
      >
        ‹
      </button>
      <button
        class="home-banner__arrow home-banner__arrow--right"
        type="button"
        aria-label="下一张"
        @click="next"
      >
        ›
      </button>
      <div class="home-banner__dots" aria-label="选择轮播图">
        <button
          v-for="(item, index) in items"
          :key="item.id"
          type="button"
          :class="{ active: index === active }"
          :aria-label="`第 ${index + 1} 张：${item.name}`"
          @click="select(index)"
        />
      </div>
    </template>
  </section>
  <div
    v-else-if="status === 'loading'"
    class="home-banner home-banner--loading"
    aria-label="banner 加载中"
  />
</template>

<style scoped>
.home-banner {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  overflow: hidden;
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.home-banner__slide {
  display: flex;
  flex-direction: column;
  color: var(--color-ink);
}

.home-banner__slide img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 6;
  object-fit: cover;
  transition: transform var(--duration-slow) var(--ease-standard);
}

.home-banner__slide:hover img {
  transform: scale(1.02);
}

.home-banner__slide span {
  padding: var(--space-4) var(--space-5);
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  color: var(--color-ink);
  transition: color var(--duration-fast) var(--ease-standard);
}

.home-banner__slide:hover span {
  color: var(--color-accent-strong);
}

.home-banner__arrow {
  position: absolute;
  top: 38%;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
  color: var(--color-ink);
  font-size: var(--text-xl);
  line-height: 1;
  cursor: pointer;
  transform: translateY(-50%);
  transition:
    background-color var(--duration-fast) var(--ease-standard),
    color var(--duration-fast) var(--ease-standard);
}

.home-banner__arrow:hover {
  background: var(--color-ink);
  color: var(--color-ink-inverse);
}

.home-banner__arrow--left {
  left: var(--space-4);
}

.home-banner__arrow--right {
  right: var(--space-4);
}

.home-banner__dots {
  position: absolute;
  bottom: calc(var(--space-5) + var(--space-5));
  left: 50%;
  display: flex;
  gap: var(--space-2);
  transform: translateX(-50%);
}

.home-banner__dots button {
  width: 8px;
  height: 8px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--color-surface) 62%, transparent);
  cursor: pointer;
  transition:
    width var(--duration-fast) var(--ease-standard),
    background-color var(--duration-fast) var(--ease-standard);
}

.home-banner__dots button.active {
  width: 24px;
  background: var(--color-accent);
}

.home-banner--loading {
  aspect-ratio: 16 / 6;
  background: var(--color-surface-muted);
  animation: banner-pulse 1.6s ease-in-out infinite;
}

@keyframes banner-pulse {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.55;
  }
}

@media (max-width: 640px) {
  .home-banner {
    border-radius: var(--radius-lg);
  }

  .home-banner__slide img {
    aspect-ratio: 16 / 9;
  }

  .home-banner__arrow {
    width: 36px;
    height: 36px;
  }

  .home-banner__dots {
    bottom: calc(var(--space-4) + var(--space-5));
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-banner__slide:hover img {
    transform: none;
  }
}
</style>
