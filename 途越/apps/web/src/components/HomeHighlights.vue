<script setup lang="ts">
/**
 * 首页核心卖点（US-UX-02）。
 *
 * 四条都对应已经上线的能力，不写「行业领先」这类无法验证的话：
 * 参数由后台统一维护、对比最多 4 台、AI 推荐带四维理由、经销商有真实地图。
 */
const highlights = [
  {
    icon: 'specs',
    title: '参数逐项可查',
    description: '动力、尺寸、安全、智能四组参数同源维护，详情页看到的就是后台录入的。',
  },
  {
    icon: 'compare',
    title: '最多 4 台并排对比',
    description: '差异行自动对齐并高亮，配置差在哪一眼就能看到，不用来回切页面。',
  },
  {
    icon: 'ai',
    title: '讲得出理由的 AI 推荐',
    description: '说出预算与用车场景，AI 按动力、能耗、空间、价格四条理由给推荐。',
  },
  {
    icon: 'map',
    title: '真实门店与到店路线',
    description: '在地图上找到最近的经销商，一键跳转导航，到店前先规划好路线。',
  },
] as const;
</script>

<template>
  <section class="section" aria-labelledby="home-highlights-title">
    <header class="section__head">
      <p class="eyebrow">WHY TUYUE</p>
      <h2 id="home-highlights-title">从看车到到店，一站走完</h2>
    </header>

    <ul class="highlights">
      <li v-for="item in highlights" :key="item.title" class="highlight" data-highlight>
        <span class="highlight__icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <g v-if="item.icon === 'specs'">
              <path d="M4 5h16" />
              <path d="M4 12h11" />
              <path d="M4 19h7" />
            </g>
            <g v-else-if="item.icon === 'compare'">
              <rect x="3" y="5" width="7" height="14" rx="1.6" />
              <rect x="14" y="5" width="7" height="14" rx="1.6" />
            </g>
            <g v-else-if="item.icon === 'ai'">
              <path d="M11 3.5l1.9 4.4 4.4 1.9-4.4 1.9L11 16.1 9.1 11.7 4.7 9.8l4.4-1.9z" />
              <path d="M18 15.5l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" />
            </g>
            <g v-else>
              <path d="M12 21c4-3.6 6-6.9 6-9.8A6 6 0 0 0 6 11.2C6 14.1 8 17.4 12 21z" />
              <circle cx="12" cy="11" r="2.2" />
            </g>
          </svg>
        </span>
        <h3 class="highlight__title">{{ item.title }}</h3>
        <p class="highlight__text">{{ item.description }}</p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.section__head {
  margin-bottom: var(--space-5);
}

.section__head .eyebrow {
  margin: 0 0 var(--space-1);
  font-size: var(--text-xs);
  font-weight: 600;
}

.section__head h2 {
  margin: 0;
  font-size: clamp(1.35rem, 2.4vw, 1.75rem);
}

.highlights {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.highlight {
  display: grid;
  gap: var(--space-2);
  align-content: start;
  padding: var(--space-5);
  border: 1px solid var(--color-line-soft);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.highlight:hover {
  border-color: var(--color-line);
  box-shadow: var(--shadow-sm);
}

.highlight__icon {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  margin-bottom: var(--space-1);
  border-radius: var(--radius-md);
  background: var(--color-brand-soft);
  color: var(--color-brand-strong);
}

.highlight__icon svg {
  width: 22px;
  height: 22px;
}

.highlight__title {
  margin: 0;
  font-size: var(--text-md);
}

.highlight__text {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.7;
  color: var(--color-ink-muted);
}

@media (max-width: 1023px) {
  .highlights {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .highlights {
    grid-template-columns: minmax(0, 1fr);
  }

  .highlight {
    padding: var(--space-4);
  }
}

@media (prefers-reduced-motion: reduce) {
  .highlight {
    transition: none;
  }
}
</style>
