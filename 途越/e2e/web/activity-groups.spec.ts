import { expect, test, type APIRequestContext } from '@playwright/test';
import { waitForApiReady } from '../support/wait-for-api';

/**
 * US-ACT-01 近期活动查看（测试：周子涵）。
 *
 * 种子数据只有一条「进行中」的活动，已结束分组、隐藏报名按钮、404 占位页
 * 都没法只靠种子数据验证，所以用例通过后台接口临时造数据，跑完删除。
 */
const apiBase = 'http://127.0.0.1:3000/api';

interface ActivityDraft {
  name: string;
  coverImageUrl: string;
  startsAt: string;
  endsAt: string;
  summary: string;
  published: boolean;
}

async function loginToken(request: APIRequestContext): Promise<string> {
  const login = await request.post(`${apiBase}/v1/auth/login`, {
    data: { username: 'admin', password: 'Admin@123' },
  });
  expect(login.ok()).toBe(true);
  const body = (await login.json()) as { data: { accessToken: string } };
  return body.data.accessToken;
}

async function createActivity(
  request: APIRequestContext,
  token: string,
  draft: ActivityDraft,
): Promise<string> {
  const response = await request.post(`${apiBase}/v1/admin/activities`, {
    headers: { authorization: `Bearer ${token}` },
    data: draft,
  });
  expect(response.ok()).toBe(true);
  const body = (await response.json()) as { data: { id: string } };
  return body.data.id;
}

test.describe.configure({ mode: 'serial' });

test.describe('官网活动分组与详情（US-ACT-01）', () => {
  let token = '';
  let endedId = '';
  let upcomingId = '';
  let unpublishedId = '';

  test.beforeAll(async ({ request }) => {
    await waitForApiReady(request);
    token = await loginToken(request);
  });

  test.afterAll(async ({ request }) => {
    for (const id of [endedId, upcomingId, unpublishedId].filter(Boolean)) {
      await request.delete(`${apiBase}/v1/admin/activities/${id}`, {
        headers: { authorization: `Bearer ${token}` },
      });
    }
  });

  test('列表渲染「进行中」「已结束」两个分组', async ({ page }) => {
    await page.goto('/activities');

    await expect(page.getByRole('heading', { level: 1, name: '品牌活动' })).toBeVisible();
    await expect(page.locator('[data-group="ongoing"]').getByRole('heading', { name: '进行中' })).toBeVisible();
    await expect(page.locator('[data-group="ended"]').getByRole('heading', { name: '已结束' })).toBeVisible();

    // 每张卡片的状态角标必须与所在分组一致
    const ongoingBadges = page.locator('[data-group="ongoing"] .activity-card__status');
    for (const badge of await ongoingBadges.all()) {
      await expect(badge).toHaveText('进行中');
    }
    const endedBadges = page.locator('[data-group="ended"] .activity-card__status');
    for (const badge of await endedBadges.all()) {
      await expect(badge).toHaveText('已结束');
    }
  });

  test('无历史活动时已结束分组给出空态', async ({ page, request }) => {
    const list = await request.get(`${apiBase}/v1/activities?includeEnded=true`);
    expect(list.ok()).toBe(true);
    const body = (await list.json()) as { data: Array<{ endsAt: string }> };
    const endedCount = body.data.filter((item) => new Date(item.endsAt).getTime() < Date.now()).length;
    test.skip(endedCount > 0, '当前存在已结束活动，空态不适用');

    await page.goto('/activities');
    await expect(page.locator('[data-group="ended"]')).toContainText('暂无已结束的活动');
  });

  test('已过期的活动归入「已结束」分组', async ({ page, request }) => {
    endedId = await createActivity(request, token, {
      name: 'E2E 已结束活动',
      coverImageUrl: '/mock/activities/activity-001.webp',
      startsAt: '2020-01-01T00:00:00.000Z',
      endsAt: '2020-01-31T23:59:59.000Z',
      summary: '用于验证已结束分组的自动化数据。',
      published: true,
    });

    await page.goto('/activities');

    const endedGroup = page.locator('[data-group="ended"]');
    const endedCard = endedGroup.locator(`[data-activity-id="${endedId}"]`);
    await expect(endedCard).toBeVisible();
    await expect(endedCard.locator('.activity-card__status')).toHaveText('已结束');

    // 同一张卡片不能既在已结束又在进行中
    await expect(page.locator(`[data-group="ongoing"] [data-activity-id="${endedId}"]`)).toHaveCount(0);
  });

  test('已结束活动详情隐藏报名按钮', async ({ page }) => {
    test.skip(!endedId, '已结束活动未创建成功');
    await page.goto(`/activities/${endedId}`);

    await expect(page.getByRole('heading', { level: 1, name: 'E2E 已结束活动' })).toBeVisible();
    await expect(page.locator('.activity-detail__status')).toHaveText('已结束');
    await expect(page.getByRole('button', { name: '立即报名' })).toHaveCount(0);
  });

  test('进行中活动详情展示报名按钮与提示', async ({ page }) => {
    await page.goto('/activities/activity-001');

    await expect(page.locator('.activity-detail__status')).toHaveText('进行中');
    const signup = page.getByRole('button', { name: '立即报名' });
    await expect(signup).toBeVisible();

    await signup.click();
    await expect(page.getByText('报名通道即将开放，敬请期待。')).toBeVisible();
  });

  test('不存在的活动 id 展示 404 占位页', async ({ page, request }) => {
    const apiResponse = await request.get(`${apiBase}/v1/activities/activity-not-exist`);
    expect(apiResponse.status()).toBe(404);
    const apiBody = (await apiResponse.json()) as { error?: { code?: string } };
    expect(apiBody.error?.code).toBe('ACTIVITY_NOT_FOUND');

    await page.goto('/activities/activity-not-exist');

    await expect(page.getByText('404', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: '活动不存在' })).toBeVisible();
    const back = page.getByRole('link', { name: '看看其他活动' });
    await expect(back).toBeVisible();

    await back.click();
    await expect(page).toHaveURL(/\/activities$/);
  });

  test('未发布的活动前台不可见', async ({ page, request }) => {
    unpublishedId = await createActivity(request, token, {
      name: 'E2E 未发布活动',
      coverImageUrl: '/mock/activities/activity-001.webp',
      startsAt: '2026-01-01T00:00:00.000Z',
      endsAt: '2099-12-31T23:59:59.000Z',
      summary: '用于验证未发布活动不对外展示的自动化数据。',
      published: false,
    });

    const list = await request.get(`${apiBase}/v1/activities?includeEnded=true`);
    expect(list.ok()).toBe(true);
    const body = (await list.json()) as { data: Array<{ id: string }> };
    expect(body.data.map((item) => item.id)).not.toContain(unpublishedId);

    await page.goto('/activities');
    await expect(page.locator(`[data-activity-id="${unpublishedId}"]`)).toHaveCount(0);

    await page.goto(`/activities/${unpublishedId}`);
    await expect(page.getByRole('heading', { name: '活动不存在' })).toBeVisible();
  });

  test('列表接口默认过滤已结束活动，includeEnded=true 才带上', async ({ request }) => {
    const filteredId = await createActivity(request, token, {
      name: 'E2E 默认过滤活动',
      coverImageUrl: '/mock/activities/activity-001.webp',
      startsAt: '2019-01-01T00:00:00.000Z',
      endsAt: '2019-01-31T23:59:59.000Z',
      summary: '用于验证列表接口默认过滤已结束活动的自动化数据。',
      published: true,
    });

    try {
      const defaults = await request.get(`${apiBase}/v1/activities`);
      expect(defaults.ok()).toBe(true);
      const defaultIds = ((await defaults.json()) as { data: Array<{ id: string }> }).data.map(
        (item) => item.id,
      );
      expect(defaultIds).not.toContain(filteredId);

      const withEnded = await request.get(`${apiBase}/v1/activities?includeEnded=true`);
      expect(withEnded.ok()).toBe(true);
      const allIds = ((await withEnded.json()) as { data: Array<{ id: string }> }).data.map(
        (item) => item.id,
      );
      expect(allIds).toContain(filteredId);
    } finally {
      await request.delete(`${apiBase}/v1/admin/activities/${filteredId}`, {
        headers: { authorization: `Bearer ${token}` },
      });
    }
  });

  test('/v1/activities/banners 不会被当成活动 id', async ({ request }) => {
    const response = await request.get(`${apiBase}/v1/activities/banners`);
    expect(response.ok()).toBe(true);
    const body = (await response.json()) as { success: boolean; data: unknown[] };
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
  });

  test('首页入口可跳转活动列表', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /查看近期品牌活动/ }).click();

    await expect(page).toHaveURL(/\/activities$/);
    await expect(page.getByRole('heading', { level: 1, name: '品牌活动' })).toBeVisible();
  });

  test('375px 窄屏下列表与详情无横向滚动', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });

    for (const path of ['/activities', '/activities/activity-001']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${path} 出现横向滚动`).toBeLessThanOrEqual(0);
    }
  });

  /** 回归用例：未开始的活动独立归入「即将开始」分组，详情页不提供可点击的报名入口（issue #60）。 */
  test('未开始的活动不应展示为进行中', async ({ page, request }) => {
    upcomingId = await createActivity(request, token, {
      name: 'E2E 未开始活动',
      coverImageUrl: '/mock/activities/activity-001.webp',
      startsAt: '2099-01-01T00:00:00.000Z',
      endsAt: '2099-01-31T23:59:59.000Z',
      summary: '用于验证未开始活动分组的自动化数据。',
      published: true,
    });

    await page.goto('/activities');
    const upcomingCard = page.locator(`[data-group="upcoming"] [data-activity-id="${upcomingId}"]`);
    await expect(upcomingCard).toBeVisible();
    await expect(upcomingCard.locator('.activity-card__status')).toHaveText('即将开始');
    await expect(page.locator(`[data-group="ongoing"] [data-activity-id="${upcomingId}"]`)).toHaveCount(0);
    await expect(page.locator(`[data-group="ended"] [data-activity-id="${upcomingId}"]`)).toHaveCount(0);

    await page.goto(`/activities/${upcomingId}`);
    await expect(page.getByRole('heading', { level: 1, name: 'E2E 未开始活动' })).toBeVisible();
    await expect(page.locator('.activity-detail__status')).toHaveText('即将开始');
    await expect(page.getByRole('button', { name: '立即报名' })).toBeDisabled();
    await expect(page.getByText('活动尚未开始，报名通道暂未开放。')).toBeVisible();
  });
});
