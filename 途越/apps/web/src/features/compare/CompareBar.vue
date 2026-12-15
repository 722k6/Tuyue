<script setup lang="ts">
import { COMPARE_MAX_SIZE } from '@tuyue/contracts';
import { onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useCompareStore } from './compare.store';

/**
 * 顶部悬浮对比栏（US-CMP-01）。
 *
 * 只要对比清单非空就常驻，让「我选了几台、还差几台能对比」一直可见——
 * 选车是跨页面的行为，用户很可能在列表页加一台、详情页再加一台，
 * 如果只在列表页显示入口，第二台车就很容易被忘掉。
 */
const store = useCompareStore();
const route = useRoute();
const router = useRouter();

onMounted(() => void store.load());

function goCompare(): void {
  if (!store.canCompare) {
    store.notice = '至少选择 2 台车型才能开始对比';
    return;
  }
  void router.push('/compare');
}
</script>

<template>
  <aside
    v-if="store.count > 0 && route.path !== '/compare'"
    class="compare-bar"
    aria-label="车型对比栏"
  >
    <div class="compare-bar__list">
      <span class="compare-bar__count">对比 {{ store.count }}/{{ COMPARE_MAX_SIZE }}</span>
      <span
        v-for="item in store.items"
        :key="item.carId"
        class="compare-bar__item"
        :data-car-id="item.carId"
      >
        {{ item.car.name }}
        <button
          type="button"
          class="compare-bar__remove"
          :aria-label="`从对比中移除 ${item.car.name}`"
          @click="store.remove(item.carId)"
        >
          ×
        </button>
      </span>
    </div>

    <div class="compare-bar__actions">
      <span v-if="!store.canCompare" class="compare-bar__hint">再选 1 台即可对比</span>
      <button type="button" class="compare-bar__ghost" @click="store.clear()">清空</button>
      <button
        type="button"
        class="compare-bar__primary"
        :disabled="!store.canCompare"
        @click="goCompare"
      >
        开始对比
      </button>
    </div>

    <p v-if="store.notice" class="compare-bar__notice" role="status">
      {{ store.notice }}
      <button type="button" class="compare-bar__notice-close" @click="store.clearNotice()">
        关闭
      </button>
    </p>
  </aside>
</template>

<style scoped>
.compare-bar {
  position: fixed;
  left: 50%;
  bottom: var(--space-5);
  z-index: var(--z-sticky);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
  width: min(1000px, calc(100vw - var(--space-6)));
  padding: var(--space-3) var(--space-4);
  border: 1px solid color-mix(in srgb, var(--color-ink-inverse) 10%, transparent);
  border-radius: var(--radius-lg);
  background: var(--color-hero-900);
  color: var(--color-surface);
  transform: translateX(-50%);
  box-shadow: var(--shadow-lg);
}

.compare-bar__list {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.compare-bar__count {
  margin-right: var(--space-1);
  font-size: var(--text-sm);
  color: color-mix(in srgb, var(--color-surface) 62%, transparent);
}

.compare-bar__item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-2) var(--space-1) var(--space-3);
  border: 1px solid color-mix(in srgb, var(--color-surface) 18%, transparent);
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--color-surface) 8%, transparent);
  font-size: var(--text-sm);
}

.compare-bar__remove {
  padding: 0 var(--space-1);
  border: 0;
  background: transparent;
  color: color-mix(in srgb, var(--color-surface) 62%, transparent);
  font-size: var(--text-base);
  line-height: 1;
  cursor: pointer;
}

.compare-bar__remove:hover {
  color: var(--color-surface);
}

.compare-bar__actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.compare-bar__hint {
  font-size: var(--text-xs);
  color: color-mix(in srgb, var(--color-surface) 62%, transparent);
}

.compare-bar__ghost {
  height: 36px;
  padding: 0 var(--space-4);
  border: 1px solid color-mix(in srgb, var(--color-surface) 24%, transparent);
  border-radius: var(--radius-pill);
  background: transparent;
  color: color-mix(in srgb, var(--color-surface) 85%, transparent);
  font-size: var(--text-sm);
  cursor: pointer;
}

.compare-bar__ghost:hover {
  background: color-mix(in srgb, var(--color-surface) 12%, transparent);
}

.compare-bar__primary {
  height: 36px;
  padding: 0 var(--space-5);
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--color-accent);
  color: var(--color-ink-inverse);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

.compare-bar__primary:hover:not(:disabled) {
  background: var(--color-accent-strong);
}

.compare-bar__primary:disabled {
  background: color-mix(in srgb, var(--color-surface) 14%, transparent);
  color: color-mix(in srgb, var(--color-surface) 62%, transparent);
  cursor: not-allowed;
}

.compare-bar__notice {
  flex-basis: 100%;
  margin: 0;
  font-size: var(--text-xs);
  color: var(--color-warning-soft);
}

.compare-bar__notice-close {
  margin-left: var(--space-2);
  border: 0;
  background: transparent;
  color: color-mix(in srgb, var(--color-surface) 62%, transparent);
  font-size: var(--text-xs);
  cursor: pointer;
}

@media (max-width: 640px) {
  .compare-bar {
    bottom: var(--space-3);
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
  }

  .compare-bar__actions {
    justify-content: flex-end;
    width: 100%;
  }
}
</style>
