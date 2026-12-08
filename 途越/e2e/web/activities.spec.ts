import { expect, test } from '@playwright/test';
import { waitForApiReady } from '../support/wait-for-api';

interface ActivityPayload {
  success: boolean;
  data: Array<{ id: string; name: string; startsAt: string; endsAt: string; published: boolean }>;
}

const RANGE_PATTERN = /^\d{4}\/\d{2}\/\d{2} - \d{4}\/\d{2}\/\d{2}$/;

test.describe('官网活动列表（US-ACT-01）', () => {
  test.beforeEach(async ({ request }) => {
    await waitForApiReady(request);
  });

  test('渲染活动卡片，含日期区间与进行中/已结束状态', async ({ page }) => {
    await page.goto('/activities');

    await expect(page.getByRole('heading', { level: 1, name: '品牌活动' })).toBeVisible();

    const cards = page.locator('.activity-card');
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThan(0);

    const first = cards.first();
    await expect(first.getByRole('heading', { level: 3 })).toHaveText(/\S+/);
    await expect(first.locator('.activity-card__range')).toHaveText(RANGE_PATTERN);
    await expect(first.locator('.activity-card__status')).toHaveText(/进行中|已结束/);
  });

  test('卡片内容来自 /v1/activities 接口，而不是写死在前端', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().includes('/v1/activities') && response.request().method() === 'GET',
    );

    await page.goto('/activities');

    const response = await responsePromise;
    expect(response.ok()).toBeTruthy();

    const body = (await response.json()) as ActivityPayload;
    expect(body.success).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);

    const names = body.data.map((item) => item.name);
    const firstTitle = await page.locator('.activity-card h3').first().innerText();
    expect(names).toContain(firstTitle);
  });

  test('点击卡片进入活动详情页', async ({ page }) => {
    await page.goto('/activities');

    const firstCard = page.locator('.activity-card').first();
    await expect(firstCard).toBeVisible();
    await firstCard.locator('a').click();

    await expect(page).toHaveURL(/\/activities\/.+/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/\S+/);
  });
});
