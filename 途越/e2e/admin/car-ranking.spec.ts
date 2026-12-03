import { expect, test } from '@playwright/test';
import { loginAs } from '../support/admin-session';
import { waitForApiReady } from '../support/wait-for-api';

/**
 * US-ADM-13：后台车型列表的权重与推荐位维护。
 * 覆盖验收点「排序生效」「推荐位开关」。
 */
test.describe('CMS 车型排序与推荐位', () => {
  test.beforeEach(async ({ page, request }) => {
    await waitForApiReady(request);
    await loginAs(page);
  });

  test('切换推荐位后立即保存，再次切换可恢复', async ({ page }) => {
    await page.goto('/cars');
    await expect(page.getByRole('heading', { level: 1, name: '车型管理' })).toBeVisible();
    await expect(page.locator('.el-table__header th', { hasText: '推荐位' })).toBeVisible();

    const toggle = page.locator('.el-table__row').first().locator('.el-switch');
    await expect(toggle).toBeVisible();

    await toggle.click();
    await expect(page.getByText('排序设置已保存').first()).toBeVisible();

    // 还原种子数据，避免影响其他浏览器用例
    await toggle.click();
    await expect(page.getByText('排序设置已保存').first()).toBeVisible();
  });

  test('点击权重表头按权重升序排列', async ({ page }) => {
    await page.goto('/cars');
    await expect(page.locator('.el-table__row').first()).toBeVisible();

    await page.locator('.el-table__header th', { hasText: '权重' }).click();

    // 最小权重是种子数据里的 20（ty-legacy-001）
    await expect(
      page.locator('.el-table__row').first().locator('.el-input-number input'),
    ).toHaveValue('20');
  });
});
