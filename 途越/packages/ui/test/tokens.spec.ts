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
});
