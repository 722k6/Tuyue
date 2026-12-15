<script setup lang="ts">
/** 兜底 404：地址写错或旧链接失效时，给一条明确的回程路，而不是白屏。 */
</script>

<template>
  <section class="not-found">
    <p class="not-found__code">404</p>
    <h1>页面不存在</h1>
    <p class="not-found__text">这个地址可能已经调整，或链接有误。可以去车型列表重新找一台车。</p>
    <div class="not-found__actions">
      <RouterLink to="/cars" class="not-found__primary">浏览车型</RouterLink>
      <RouterLink to="/" class="not-found__link">回到首页</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.not-found {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-8) var(--space-5);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
  text-align: center;
}

.not-found__code {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-4xl);
  font-weight: var(--weight-extrabold);
  line-height: 1;
  color: var(--color-neutral-500);
}

.not-found h1 {
  margin: 0;
  font-size: var(--text-2xl);
}

.not-found__text {
  margin: 0 0 var(--space-4);
  max-width: 46ch;
  color: var(--color-ink-soft);
}

.not-found__actions {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.not-found__primary {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-brand);
  color: var(--color-ink-inverse);
  font-size: var(--text-base);
  font-weight: var(--weight-semibold);
  transition: background-color var(--duration-fast) var(--ease-standard);
}

.not-found__primary:hover {
  background: var(--color-accent-strong);
  color: var(--color-ink-inverse);
}

.not-found__link {
  font-size: var(--text-sm);
  color: var(--color-ink-muted);
  text-decoration: underline;
  text-underline-offset: 4px;
}

.not-found__link:hover {
  color: var(--color-accent-strong);
}
</style>
