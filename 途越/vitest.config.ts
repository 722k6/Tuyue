import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: { reporter: ['text'] },
    // vitest 5 移除了 environmentMatchGlobs，按项目区分运行环境
    projects: [
      {
        test: {
          name: 'node',
          include: ['apps/api/**/*.spec.ts', 'packages/**/*.spec.ts'],
          exclude: ['**/node_modules/**', '**/dist/**', '**/*.e2e-spec.ts'],
        },
      },
      {
        // dom 项目要挂载 .vue 组件，必须带上 vue 插件，否则 SFC 会被当成普通 TS 解析
        plugins: [vue()],
        test: {
          name: 'dom',
          include: ['apps/{web,admin}/**/*.spec.ts'],
          exclude: ['**/node_modules/**', '**/dist/**'],
          environment: 'jsdom',
        },
      },
    ],
  },
});
