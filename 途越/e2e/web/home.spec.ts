import { expect, test } from '@playwright/test';
import { waitForApiReady } from '../support/wait-for-api';

/**
 * 首页改版（US-UX-02）。
 *
 * 只断言访客能看到的结论：品牌 Hero、热门车型、核心卖点是否都在，状态是否完整，
 * 手机上会不会被横着挤出去。热度排序的具体数值由单测（home.store.spec.ts）守。
 */
test.describe('首页改版（US-UX-02）', () => {
  test.beforeEach(async ({ request }) => {
    await waitForApiReady(request);
  });

  test('品牌 Hero 展示主推车型，两个 CTA 分别进入车型列表与 AI 选车', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toContainText('选对那台车');

    // 主推车来自热门车型第一名，点击直接进详情
    const heroCard = page.getByRole('link', { name: /查看热门车型/ });
    await expect(heroCard).toBeVisible();
    await expect(heroCard).toContainText('途越远行');

    await page.getByRole('link', { name: /浏览全部车型/ }).click();
    await expect(page).toHaveURL(/\/cars$/);

    await page.goto('/');
    await page.getByRole('link', { name: '让 AI 帮我选' }).click();
    await expect(page).toHaveURL(/\/ai$/);
  });

  test('热门车型按热度排序，卡片可进入详情', async ({ page }) => {
    await page.goto('/');

    const section = page.getByRole('region', { name: '热门车型' });
    await expect(section).toBeVisible();

    const cards = section.locator('.car-card');
    await expect(cards.first()).toBeVisible();
    // 种子数据里热度最高的是「途越远行」，推荐位置顶后仍是第一张
    await expect(cards.first()).toHaveAttribute('data-car-id', 'ty-suv-001');

    await cards.first().getByRole('link', { name: '查看车型详情' }).click();
    await expect(page).toHaveURL(/\/cars\/ty-suv-001$/);
  });

  test('核心卖点四条齐全', async ({ page }) => {
    await page.goto('/');

    const highlights = page.locator('[data-highlight]');
    await expect(highlights).toHaveCount(4);
    await expect(page.getByRole('heading', { name: '从看车到到店，一站走完' })).toBeVisible();
  });

  test('手机 375px 下首页无横向溢出', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('.car-card').first()).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('热门车型加载失败时给出错误态与重试入口', async ({ page }) => {
    await page.route('**/api/v1/cars**', (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ success: false }),
      }),
    );

    await page.goto('/');
    await expect(page.getByText('热门车型加载失败', { exact: true })).toBeVisible();

    // 解除拦截后重试应当恢复，而不是一直卡在错误态
    await page.unroute('**/api/v1/cars**');
    await page.getByRole('button', { name: '重新加载' }).click();
    await expect(page.locator('.car-card').first()).toBeVisible();
  });
});
