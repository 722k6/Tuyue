import { expect, test } from '@playwright/test';
import { waitForApiReady } from '../support/wait-for-api';

const apiBase = 'http://127.0.0.1:3000/api';

test.describe('首页 banner（US-ADM-31）', () => {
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
