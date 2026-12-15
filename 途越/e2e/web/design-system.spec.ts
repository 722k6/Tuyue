import { expect, test } from '@playwright/test';

/**
 * US-UX-01 设计规范示例页回归（走查：唐轩）。
 *
 * 示例页是规范落地的活文档：token 被改坏、基础组件样式跑偏、
 * 或页面在窄屏溢出，这里都应当第一时间拦住。
 */
test.describe('设计规范示例页（US-UX-01）', () => {
  test('示例页渲染标题与全部规范区块', async ({ page }) => {
    await page.goto('/design-system');

    await expect(page.getByRole('heading', { level: 1, name: '途越设计规范' })).toBeVisible();
    await expect(page.locator('.ds__block')).toHaveCount(8);
    await expect(page.locator('.ds__swatch')).toHaveCount(25);
    await expect(page.locator('.app-tag').first()).toBeVisible();
    await expect(page.locator('.app-card').first()).toBeVisible();
    await expect(page.locator('.section-heading').first()).toBeVisible();
  });

  test('基础组件按规范渲染尺寸与圆角', async ({ page }) => {
    await page.goto('/design-system');

    const primary = page.locator('.app-button[data-variant="primary"]').first();
    await expect(primary).toHaveCSS('height', '40px');
    await expect(primary).toHaveCSS('border-radius', '12px');

    for (const [label, height] of [
      ['尺寸 sm', '32px'],
      ['尺寸 md', '40px'],
      ['尺寸 lg', '48px'],
    ] as const) {
      await expect(page.locator('.app-button', { hasText: label })).toHaveCSS('height', height);
    }
  });

  test('关键 token 已注入到页面', async ({ page }) => {
    await page.goto('/design-system');

    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      const read = (name: string) => style.getPropertyValue(name).trim();
      return {
        brand600: read('--color-brand-600'),
        ink: read('--color-ink'),
        surfaceSunken: read('--color-surface-sunken'),
        radiusLg: read('--radius-lg'),
        containerMax: read('--container-max'),
        bodyBg: getComputedStyle(document.body).backgroundColor,
      };
    });

    expect(tokens).toEqual({
      brand600: '#15181d',
      ink: '#0f1115',
      surfaceSunken: '#eef0f3',
      radiusLg: '20px',
      containerMax: '1200px',
      bodyBg: 'rgb(238, 240, 243)',
    });
  });

  test('键盘 Tab 可见焦点环', async ({ page }) => {
    await page.goto('/design-system');

    await page.keyboard.press('Tab');
    const focus = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return null;
      const style = getComputedStyle(el);
      return {
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
      };
    });

    expect(focus).toEqual({ outlineStyle: 'solid', outlineWidth: '2px' });
  });

  test('375px 窄屏无横向滚动', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/design-system');
    await expect(page.getByRole('heading', { level: 1, name: '途越设计规范' })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
