<script setup lang="ts">
import { onMounted } from 'vue';
import HomeBanner from '../components/HomeBanner.vue';
import { useHealthStore } from '../stores/health';

const health = useHealthStore();
onMounted(() => health.check());
</script>

<template>
  <HomeBanner />
  <section>
    <p class="eyebrow">TUYUE AUTO</p>
    <h1>探索适合你的途越汽车</h1>
    <p>浏览车型、智能选车并对比关键参数，找到更合适的出行方案。</p>
    <p class="status" :data-status="health.status">服务状态：{{ health.status }}</p>
    <p>
      <RouterLink to="/activities" class="home-entry">查看近期品牌活动 →</RouterLink>
    </p>
  </section>
</template>
