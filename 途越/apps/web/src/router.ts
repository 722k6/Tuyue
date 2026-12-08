import { createRouter, createWebHistory } from 'vue-router';
import ActivityDetailPage from './pages/ActivityDetailPage.vue';
import ActivityListPage from './pages/ActivityListPage.vue';
import AiPage from './pages/AiPage.vue';
import CarDetailPage from './pages/CarDetailPage.vue';
import CarsPage from './pages/CarsPage.vue';
import ComparePage from './pages/ComparePage.vue';
import DealerListPage from './pages/DealerListPage.vue';
import HomePage from './pages/HomePage.vue';
import NotFoundPage from './pages/NotFoundPage.vue';

export const router = createRouter({
  history: createWebHistory(),
  // 切页面回到顶部，否则从长列表点进详情会停在页面中段
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', component: HomePage },
    { path: '/cars', component: CarsPage },
    { path: '/cars/:id', component: CarDetailPage },
    { path: '/activities', component: ActivityListPage },
    // US-ACT-01：活动详情，已结束的活动也走这个路由，页内隐藏报名入口
    { path: '/activities/:id', component: ActivityDetailPage },
    { path: '/dealers', component: DealerListPage },
    // US-AI-02/03/04：推荐理由、连续追问与卡片操作统一在同一页面。
    { path: '/ai', component: AiPage },
    // US-CMP-01/02：对比页不再是占位页
    { path: '/compare', component: ComparePage },
    // 兜底 404：地址写错时不白屏
    { path: '/:pathMatch(.*)*', component: NotFoundPage },
  ],
});
