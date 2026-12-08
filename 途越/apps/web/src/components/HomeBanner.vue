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
 * 把「有没有轮播」告诉首页：种子数据里一条轮播都没配时，首页整段「品牌活动」
 * 不该顶着一个空标题占位（US-UX-02）。失败也按 0 处理，宁可少一段也不留空壳。
 */
const emit = defineEmits<{ 'update:count': [number] }>();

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
    emit('update:count', items.value.length);
    timer = globalThis.setInterval(next, 5_000);
  } catch {
    status.value = 'error';
    emit('update:count', 0);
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
  width: min(1180px, calc(100% - 32px));
  aspect-ratio: 16 / 6;
  margin: 24px auto 40px;
  overflow: hidden;
  border-radius: 20px;
  background: #e9eef3;
}
.home-banner__slide {
  display: block;
  width: 100%;
  height: 100%;
  color: #fff;
}
.home-banner__slide img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.home-banner__slide span {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 42px 28px 24px;
  font-size: clamp(20px, 3vw, 34px);
  font-weight: 700;
  background: linear-gradient(transparent, rgb(5 18 30 / 78%));
}
.home-banner__arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 42px;
  height: 42px;
  border: 0;
  border-radius: 999px;
  background: rgb(0 0 0 / 42%);
  color: #fff;
  font-size: 30px;
  cursor: pointer;
}
.home-banner__arrow--left {
  left: 16px;
}
.home-banner__arrow--right {
  right: 16px;
}
.home-banner__dots {
  position: absolute;
  bottom: 14px;
  left: 50%;
  display: flex;
  gap: 8px;
  transform: translateX(-50%);
}
.home-banner__dots button {
  width: 9px;
  height: 9px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: rgb(255 255 255 / 55%);
  cursor: pointer;
}
.home-banner__dots button.active {
  width: 24px;
  background: #fff;
}
.home-banner--loading {
  animation: pulse 1.4s infinite alternate;
}
@keyframes pulse {
  to {
    opacity: 0.55;
  }
}
@media (max-width: 640px) {
  .home-banner {
    width: calc(100% - 20px);
    aspect-ratio: 4 / 3;
    border-radius: 14px;
  }
  .home-banner__slide span {
    padding: 36px 18px 18px;
  }
  .home-banner__arrow {
    width: 36px;
    height: 36px;
  }
}
</style>
