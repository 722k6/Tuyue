import { createPinia } from 'pinia';
import { createApp } from 'vue';
import '@tuyue/ui/tokens.css';
import '@tuyue/ui/base.css';
import App from './App.vue';
import { router } from './router';
import './style.css';

createApp(App).use(createPinia()).use(router).mount('#app');
