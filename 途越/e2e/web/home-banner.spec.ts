import { expect, test } from '@playwright/test';
import { waitForApiReady } from '../support/wait-for-api';

const apiBase = 'http://127.0.0.1:3000/api';

test.describe('首页 banner（US-ADM-31）', () => {
  /**
   * issue #81：种子活动默认配置首页轮播，首页「品牌活动」段应直接渲染轮播，
   * 而不是只剩空态说明。其它用例可能并发创建轮播，所以只断言「有轮播」且链接指向活动页。
   */
  test('种子活动默认配置首页轮播，首页品牌活动段渲染轮播图', async ({ page, request }) => {
    await waitForApiReady(request);

    const response = await request.get(`${apiBase}/v1/activities/banners`);
    expect(response.ok()).toBe(true);
    const body = (await response.json()) as {
      data: Array<{ id: string; name: string; imageUrl: string; link: string }>;
    };
    const seed = body.data.find((item) => item.id === 'activity-001');
    expect(seed, '种子活动 activity-001 缺少首页轮播配置').toBeTruthy();
    expect(seed!.imageUrl).toBe('/mock/activities/activity-001.webp');
    expect(seed!.link).toBe('/activities/activity-001');

    // 轮播图素材可访问（由官网应用的 public 目录提供）
    const image = await request.get(`http://127.0.0.1:5173/mock/activities/activity-001.webp`);
    expect(image.ok()).toBe(true);
    expect(image.headers()['content-type'] ?? '').toContain('image/');

    await page.goto('/');
    await expect(page.locator('.home-banner')).toBeVisible();
    const slide = page.locator('.home-banner a.home-banner__slide').first();
    await expect(slide).toBeVisible();
    expect(await slide.getAttribute('href')).toMatch(/^\/activities(\/|$)/);
  });

  test('后台配置后首页按顺序展示并支持站内跳转', async ({ page, request }) => {
    await waitForApiReady(request);
    const login = await request.post(`${apiBase}/v1/auth/login`, {
      data: { username: 'admin', password: 'Admin@123' },
    });
    expect(login.ok()).toBe(true);
    const token = (await login.json()).data.accessToken as string;

    const created = await request.post(`${apiBase}/v1/admin/activities`, {
      headers: { authorization: `Bearer ${token}` },
      data: {
        name: 'E2E 首页轮播活动',
        coverImageUrl: '/mock/activities/activity-001.webp',
        startsAt: '2026-01-01T00:00:00.000Z',
        endsAt: '2099-12-31T23:59:59.000Z',
        summary: '首页轮播自动化验证',
        published: true,
        showOnHomeBanner: true,
        bannerImageUrl: '/mock/activities/activity-001.webp',
        bannerLink: '/activities',
        bannerOrder: 1,
      },
    });
    expect(created.ok()).toBe(true);
    const id = (await created.json()).data.id as string;

    try {
      await page.goto('/');
      const banner = page.getByRole('link', { name: /E2E 首页轮播活动/ });
      await expect(banner).toBeVisible();
      await banner.click();
      await expect(page).toHaveURL(/\/activities$/);
    } finally {
      await request.delete(`${apiBase}/v1/admin/activities/${id}`, {
        headers: { authorization: `Bearer ${token}` },
      });
    }
  });
});
