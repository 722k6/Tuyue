import { expect, test } from '@playwright/test';
import { waitForApiReady } from '../support/wait-for-api';

interface ActivityPayload {
  success: boolean;
  data: Array<{ id: string; name: string; startsAt: string; endsAt: string; published: boolean }>;
}

const RANGE_PATTERN = /^\d{4}\/\d{2}\/\d{2} - \d{4}\/\d{2}\/\d{2}$/;

/**
 * 种子活动（packages/test-utils 的 mockActivities），时间按当天偏移生成，
 * 所以这些 id 在任何一天跑都是同一种形态：
 * - activity-001 进行中、activity-002 即将开始、activity-003 已结束、activity-004 未发布。
 */
const ONGOING = { id: 'activity-001', name: '秋日探索季' };
const UPCOMING = { id: 'activity-002', name: '冬季试驾周' };
const ENDED = { id: 'activity-003', name: '夏日回馈季' };
const DRAFT = { id: 'activity-004', name: '内部筹备中活动' };

test.describe('官网活动列表（US-ACT-01）', () => {
  test.beforeEach(async ({ request }) => {
    await waitForApiReady(request);
  });

  test('按「进行中 / 即将开始」分组，已结束与未发布的活动不出现', async ({ page }) => {
    await page.goto('/activities');

    await expect(page.getByRole('heading', { level: 1, name: '品牌活动' })).toBeVisible();

    const ongoingGroup = page.locator('[data-group-status="ongoing"]');
    await expect(ongoingGroup.getByRole('heading', { level: 2 })).toContainText('进行中');
    await expect(ongoingGroup.locator('.activity-card', { hasText: ONGOING.name })).toBeVisible();

    const upcomingGroup = page.locator('[data-group-status="upcoming"]');
    await expect(upcomingGroup.getByRole('heading', { level: 2 })).toContainText('即将开始');
    await expect(upcomingGroup.locator('.activity-card', { hasText: UPCOMING.name })).toBeVisible();

    // 分组顺序：进行中排在即将开始前面
    const groupStatuses = await page
      .locator('[data-group-status]')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-group-status')));
    expect(groupStatuses).toEqual(['ongoing', 'upcoming']);

    // 已结束的活动被接口过滤掉，未发布的草稿则任何入口都不该出现
    await expect(page.locator('.activity-card', { hasText: ENDED.name })).toHaveCount(0);
    await expect(page.locator('.activity-card', { hasText: DRAFT.name })).toHaveCount(0);
  });

  test('卡片渲染时间区间与分组状态标签', async ({ page }) => {
    await page.goto('/activities');

    const card = page.locator('.activity-card', { hasText: ONGOING.name });
    await expect(card.locator('.activity-card__range')).toHaveText(RANGE_PATTERN);
    await expect(card.locator('.activity-card__status')).toHaveText('进行中');
    await expect(card.locator('.activity-card__summary')).not.toBeEmpty();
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

    const renderedTitles = await page.locator('.activity-card__title').allTextContents();
    for (const activity of body.data) {
      expect(renderedTitles.join(' ')).toContain(activity.name);
    }
  });

  test('点卡片进详情：进行中的活动保留报名入口', async ({ page }) => {
    await page.goto('/activities');

    await page
      .locator('.activity-card', { hasText: ONGOING.name })
      .locator('.activity-card__more')
      .click();

    await expect(page).toHaveURL(new RegExp(`/activities/${ONGOING.id}$`));
    await expect(page.getByRole('heading', { level: 1, name: ONGOING.name })).toBeVisible();
    await expect(page.getByTestId('activity-range')).toHaveText(RANGE_PATTERN);
    await expect(page.getByTestId('activity-signup')).toBeVisible();
    await expect(page.getByTestId('activity-ended')).toHaveCount(0);
  });

  test('已结束的活动详情可打开，但报名入口被隐藏', async ({ page }) => {
    await page.goto(`/activities/${ENDED.id}`);

    await expect(page.getByRole('heading', { level: 1, name: ENDED.name })).toBeVisible();
    await expect(page.locator('.activity-detail__badge')).toHaveText('已结束');
    await expect(page.getByTestId('activity-ended')).toBeVisible();
    await expect(page.getByTestId('activity-signup')).toHaveCount(0);
  });

  test('详情 404：不存在的 id 与未发布草稿都落到占位页', async ({ page }) => {
    await page.goto('/activities/activity-not-exist');
    await expect(page.locator('.empty-state__title')).toHaveText('活动不存在');
    await expect(page.getByRole('button', { name: '查看近期活动' })).toBeVisible();

    await page.goto(`/activities/${DRAFT.id}`);
    await expect(page.locator('.empty-state__title')).toHaveText('活动不存在');
  });
});
