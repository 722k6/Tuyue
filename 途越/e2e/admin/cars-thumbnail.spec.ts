import { expect, test } from '@playwright/test';
import { loginAs } from '../support/admin-session';
import { waitForApiReady } from '../support/wait-for-api';

/**
 * 回归：issue #101。
 *
 * 种子车型主图 /mock/cars/*.webp 只存在于 apps/web/public/mock，
 * API 未托管 /mock 时后台 resolveAssetUrl 拼出的地址 404，列表主图全是「无图」。
 */
test('车型管理列表主图能正常加载，不出现「无图」占位', async ({ page, request }) => {
  await waitForApiReady(request);
  await loginAs(page);
  await page.goto('/cars');

  await expect(page.getByRole('heading', { level: 1, name: '车型管理' })).toBeVisible();
  await expect(page.locator('.el-table__row').first()).toBeVisible();

  const image = page.locator('.el-table__row img').first();
  await expect(image).toBeVisible();
  await expect
    .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await expect(page.locator('.el-table').getByText('无图')).toHaveCount(0);
});
