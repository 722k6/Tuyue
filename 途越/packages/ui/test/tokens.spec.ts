import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * 设计变量的守卫测试。
 *
 * 这类测试不验证像素，只守两件容易悄悄退化的事：
 * 1. tokens 里的关键变量被改名/删掉 —— 页面会直接退化成浏览器默认样式；
 * 2. 官网或后台忘了引入 tokens.css —— 改版前正是两端各写一份 :root 才导致分叉，
 *    这里把「必须从同一份变量取色」钉成断言。
 *
 * 路径按 vitest 的工作目录（仓库根）拼：jsdom 环境里 import.meta.url 不是
 * file 协议，fileURLToPath 会直接抛 "The URL must be of scheme file"。
 */
const repoRoot = process.cwd();
const tokens = readFileSync(resolve(repoRoot, 'packages/ui/src/tokens.css'), 'utf8');
const webMain = readFileSync(resolve(repoRoot, 'apps/web/src/main.ts'), 'utf8');
const adminMain = readFileSync(resolve(repoRoot, 'apps/admin/src/main.ts'), 'utf8');
const homeHero = readFileSync(resolve(repoRoot, 'apps/web/src/components/HomeHero.vue'), 'utf8');
const homeHighlights = readFileSync(
  resolve(repoRoot, 'apps/web/src/components/HomeHighlights.vue'),
  'utf8',
);

const requiredTokens = [
  '--color-brand',
  '--color-brand-strong',
  '--color-brand-soft',
  '--color-ink',
  '--color-ink-muted',
  '--color-surface',
  '--color-surface-sunken',
  '--color-surface-muted',
  '--color-line',
  '--color-line-soft',
  '--color-hero-700',
  '--color-hero-800',
  '--color-hero-900',
  '--color-danger',
  '--color-success',
  '--color-warning',
  '--space-1',
  '--space-8',
  '--radius-sm',
  '--radius-lg',
  '--radius-pill',
  '--shadow-sm',
  '--shadow-lg',
  '--shadow-hero',
  '--shadow-focus',
  '--text-base',
  '--text-xl',
  '--font-sans',
  '--duration-base',
  '--z-header',
  '--container-max',
];

describe('设计变量', () => {
  it('关键变量都在 tokens.css 里定义', () => {
    const missing = requiredTokens.filter((token) => !tokens.includes(`${token}:`));

    expect(missing).toEqual([]);
  });

  it('只在一处定义 :root，避免又出现两份互相覆盖的变量表', () => {
    const rootBlocks = tokens.match(/:root\s*\{/g) ?? [];

    expect(rootBlocks).toHaveLength(1);
  });

  it('官网与后台都从 @tuyue/ui 引入变量与基础样式', () => {
    for (const source of [webMain, adminMain]) {
      expect(source).toContain('@tuyue/ui/tokens.css');
      expect(source).toContain('@tuyue/ui/base.css');
    }
  });

  it('后台把 Element Plus 主题映射排在 EP 默认样式之后', () => {
    const epIndex = adminMain.indexOf('element-plus/dist/index.css');
    const themeIndex = adminMain.indexOf('@tuyue/ui/element-theme.css');

    expect(epIndex).toBeGreaterThan(-1);
    expect(themeIndex).toBeGreaterThan(epIndex);
  });

  it('Hero 深色板与专用阴影收在 tokens.css 里', () => {
    // 「旗舰展厅」世界：碳纤舞台三阶 + 展台大落影（不再是旧藏蓝渐变与纸页硬投影）
    expect(tokens).toMatch(/--color-hero-900:\s*#0a0c0f/);
    expect(tokens).toMatch(/--color-hero-800:\s*#12151a/);
    expect(tokens).toMatch(/--color-hero-700:\s*#1c2128/);
    expect(tokens).toMatch(/--shadow-hero:\s*0 30px 80px rgb\(0 0 0 \/ 48%\)/);
  });

  it('首页 Hero 的颜色、字号与阴影全部走设计变量', () => {
    // 走查 D-01 / D-02 / D-03：不允许再回到规范外的色值、字号与自定义阴影
    expect(homeHero).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    expect(homeHero).not.toMatch(/font-size:\s*\d+(?:\.\d+)?px/);
    expect(homeHero).not.toMatch(/box-shadow:\s*\d/);
    expect(homeHero).toContain('var(--color-hero-900)');
    expect(homeHero).toContain('var(--shadow-hero)');
    expect(homeHero).toContain('var(--text-md)');
    expect(homeHero).toContain('var(--text-lg)');
  });

  it('核心卖点区圆角、色值与字号全部走设计变量', () => {
    // 「旗舰展厅」世界：卖点区是四张白色圆角展板，守卫保持同样意图的更强形式：
    // 不写死色值、不写死字号、不写死圆角像素，圆角与描边只走 tokens。
    expect(homeHighlights).not.toContain('border-radius: 12px');
    expect(homeHighlights).not.toMatch(/font-size:\s*13\.5px/);
    expect(homeHighlights).not.toMatch(/font-size:\s*\d+(?:\.\d+)?px/);
    expect(homeHighlights).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    expect(homeHighlights).not.toMatch(/border-radius:\s*\d+(?:\.\d+)?px/);
    expect(homeHighlights).toContain('var(--radius-lg)');
    expect(homeHighlights).toContain('var(--color-line)');
  });
});
