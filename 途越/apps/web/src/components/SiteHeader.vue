<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';

/**
 * 官网顶部导航（US-SYS-03）——「旗舰展厅」视觉世界。
 *
 * 悬浮白色导航条：圆角品牌章、当前项罗索红短下划线，手机端收成抽屉菜单。
 * 手机端收成抽屉菜单。
 */
const links = [
  { to: '/cars', label: '车型' },
  { to: '/activities', label: '品牌活动' },
  { to: '/dealers', label: '经销商' },
  { to: '/compare', label: '车型对比' },
  { to: '/ai', label: 'AI 选车' },
];

const open = ref(false);
const route = useRoute();

watch(
  () => route.fullPath,
  () => {
    open.value = false;
  },
);
</script>

<template>
  <a class="skip-link" href="#main">跳到主要内容</a>

  <header class="site-header" :data-open="open">
    <div class="site-header__inner">
      <RouterLink to="/" class="brand">
        <img class="brand__mark" src="/brand/tuyue-mark.png" alt="" aria-hidden="true" />
        <span class="brand__text">途越汽车</span>
      </RouterLink>

      <button
        type="button"
        class="nav-toggle"
        :aria-expanded="open"
        aria-controls="site-nav"
        @click="open = !open"
      >
        <span class="sr-only">{{ open ? '收起导航菜单' : '展开导航菜单' }}</span>
        <span class="nav-toggle__bar" aria-hidden="true" />
        <span class="nav-toggle__bar" aria-hidden="true" />
        <span class="nav-toggle__bar" aria-hidden="true" />
      </button>

      <nav id="site-nav" class="site-nav" :class="{ 'is-open': open }" aria-label="主导航">
        <RouterLink v-for="link in links" :key="link.to" :to="link.to" class="site-nav__link">
          {{ link.label }}
        </RouterLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.skip-link {
  position: absolute;
  top: 0;
  left: -9999px;
  z-index: 60;
  padding: var(--space-2) var(--space-4);
  border-radius: 0 0 var(--radius-sm) var(--radius-sm);
  background: var(--color-accent);
  color: var(--color-ink-inverse);
}

.skip-link:focus {
  left: 0;
}

.site-header {
  position: sticky;
  top: 0;
  z-index: var(--z-header);
  border-bottom: 1px solid var(--color-line);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.site-header__inner {
  display: flex;
  gap: var(--space-4);
  align-items: center;
  justify-content: space-between;
  max-width: var(--container-max);
  min-height: var(--header-height);
  margin: 0 auto;
  padding: 0 var(--container-gutter);
}

.brand {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  letter-spacing: var(--tracking-normal);
  color: var(--color-ink);
}

.brand:hover {
  color: var(--color-ink);
}

.brand__mark {
  display: block;
  width: 36px;
  height: auto;
  flex: none;
}

.site-nav {
  display: flex;
  gap: var(--space-2);
  align-items: center;
}

.site-nav__link {
  position: relative;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-xs);
  font-size: var(--text-base);
  font-weight: var(--weight-medium);
  color: var(--color-ink-soft);
  transition:
    color var(--duration-fast) var(--ease-standard),
    background-color var(--duration-fast) var(--ease-standard);
}

.site-nav__link:hover {
  background: var(--color-surface-muted);
  color: var(--color-ink);
}

.site-nav__link.router-link-active {
  font-weight: var(--weight-semibold);
  color: var(--color-ink);
}

.site-nav__link.router-link-active::after {
  content: '';
  position: absolute;
  right: var(--space-3);
  bottom: 2px;
  left: var(--space-3);
  height: 2px;
  border-radius: var(--radius-pill);
  background: var(--color-accent);
}

.nav-toggle {
  display: none;
  flex-direction: column;
  gap: 4px;
  justify-content: center;
  width: 42px;
  height: 42px;
  padding: 0 11px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  cursor: pointer;
}

.nav-toggle__bar {
  display: block;
  height: 2px;
  border-radius: var(--radius-pill);
  background: var(--color-ink);
  transition: transform var(--duration-base) var(--ease-standard);
}

@media (max-width: 900px) {
  .site-nav {
    gap: 0;
  }

  .site-nav__link {
    padding: var(--space-2) var(--space-2);
  }
}

@media (max-width: 640px) {
  .nav-toggle {
    display: flex;
  }

  .site-nav {
    position: absolute;
    top: 100%;
    right: 0;
    left: 0;
    display: none;
    flex-direction: column;
    gap: 0;
    align-items: stretch;
    padding: var(--space-2) var(--container-gutter) var(--space-4);
    border-bottom: 1px solid var(--color-line);
    border-radius: 0 0 var(--radius-lg) var(--radius-lg);
    background: var(--color-surface);
    box-shadow: var(--shadow-md);
  }

  .site-nav.is-open {
    display: flex;
  }

  .site-nav__link {
    padding: var(--space-3) var(--space-2);
    border-bottom: 1px solid var(--color-line-soft);
    border-radius: 0;
  }

  .site-nav__link.router-link-active::after {
    display: none;
  }

  .site-header[data-open='true'] .nav-toggle__bar:nth-child(2) {
    transform: translateY(6px) rotate(45deg);
  }

  .site-header[data-open='true'] .nav-toggle__bar:nth-child(3) {
    opacity: 0;
  }

  .site-header[data-open='true'] .nav-toggle__bar:nth-child(4) {
    transform: translateY(-6px) rotate(-45deg);
  }
}
</style>
