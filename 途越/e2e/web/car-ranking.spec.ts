import { expect, test } from '@playwright/test';
import { waitForApiReady } from '../support/wait-for-api';

/** US-ADM-13：推荐车型在前台置顶并显示「推荐」角标。 */
test('推荐车型置顶并显示推荐角标', async ({ page, request }) => {
  await waitForApiReady(request);
  await page.goto('/cars');

  const firstCard = page.locator('.car-card').first();
  await expect(firstCard.getByText('推荐', { exact: true })).toBeVisible();
  // 种子数据中权重最高且被推荐的是「途越远行」
  await expect(firstCard).toContainText('途越远行');
});
