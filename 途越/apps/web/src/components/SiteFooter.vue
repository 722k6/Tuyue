<script setup lang="ts">
/**
 * 官网页脚（US-SYS-03）——「旗舰展厅」视觉世界。
 *
 * 曜石黑整版收尾：站点地图 + 联系 + 版权三段式，冷白文字与罗索红点睛。
 */
const columns = [
  {
    title: '看车',
    links: [
      { to: '/cars', label: '全部车型' },
      { to: '/compare', label: '车型对比' },
      { to: '/ai', label: 'AI 选车' },
    ],
  },
  {
    title: '了解途越',
    links: [
      { to: '/activities', label: '品牌活动' },
      { to: '/dealers', label: '经销商网络' },
    ],
  },
];

const year = new Date().getFullYear();
</script>

<template>
  <footer class="site-footer">
    <div class="site-footer__inner">
      <div class="site-footer__brand">
        <p class="site-footer__logo">途越汽车</p>
        <p class="site-footer__slogan">让每一次出发都从容。</p>
        <p class="site-footer__contact">服务热线 400-000-0000 · 每日 9:00–21:00</p>
      </div>

      <nav
        v-for="column in columns"
        :key="column.title"
        class="site-footer__column"
        :aria-label="column.title"
      >
        <h2 class="site-footer__title">{{ column.title }}</h2>
        <RouterLink
          v-for="link in column.links"
          :key="link.to"
          :to="link.to"
          class="site-footer__link"
        >
          {{ link.label }}
        </RouterLink>
      </nav>
    </div>

    <div class="site-footer__legal">
      <span>© {{ year }} 途越汽车 · 本站为教学演示项目</span>
      <span>演示数据由 Mock API 提供，不代表真实车款与价格</span>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  margin-top: var(--space-8);
  background: var(--color-hero-900);
  color: var(--color-ink-inverse);
}

.site-footer__inner {
  display: grid;
  grid-template-columns: minmax(260px, 1.6fr) repeat(2, minmax(120px, 1fr));
  gap: var(--space-6);
  max-width: var(--container-max);
  margin: 0 auto;
  padding: var(--space-8) var(--container-gutter);
}

.site-footer__logo {
  margin: 0 0 var(--space-2);
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: var(--weight-bold);
  color: var(--color-ink-inverse);
}

.site-footer__slogan {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  color: var(--color-neutral-300);
}

.site-footer__contact {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--color-neutral-400);
}

.site-footer__column {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  align-items: flex-start;
}

.site-footer__title {
  margin: 0 0 var(--space-2);
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-ink-inverse);
}

.site-footer__link {
  font-size: var(--text-sm);
  color: var(--color-neutral-400);
}

.site-footer__link:hover {
  color: var(--color-ink-inverse);
}

.site-footer__legal {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-5);
  justify-content: space-between;
  max-width: var(--container-max);
  margin: 0 auto;
  padding: var(--space-4) var(--container-gutter);
  border-top: 1px solid color-mix(in srgb, var(--color-ink-inverse) 10%, transparent);
  font-size: var(--text-xs);
  color: var(--color-neutral-400);
}

@media (max-width: 760px) {
  .site-footer__inner {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    padding-top: var(--space-7);
  }

  .site-footer__brand {
    grid-column: 1 / -1;
  }
}

@media (max-width: 640px) {
  .site-footer {
    margin-top: var(--space-7);
  }

  .site-footer__inner {
    gap: var(--space-5);
  }

  .site-footer__legal {
    flex-direction: column;
  }
}
</style>
