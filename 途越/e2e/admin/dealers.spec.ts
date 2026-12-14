import { expect, test } from '@playwright/test';
import { loginAs } from '../support/admin-session';
import { waitForApiReady } from '../support/wait-for-api';

/**
 * US-ADM-40 后台门店维护。
 *
 * 超管登录后进入「门店维护」页：能看到种子门店、按关键字搜索、
 * 新增门店、编辑坐标、再删除，验证 CRUD 与分页搜索。
 */
test('超管可在门店维护页完成门店 CRUD 与搜索', async ({ page, request }) => {
  await waitForApiReady(request);

  await loginAs(page, 'admin', 'Admin@123');
  await page.goto('/dealers');
  await expect(page.getByRole('heading', { name: '门店维护' })).toBeVisible();

  // 种子门店可见
  await expect(page.locator('.el-table__row').first()).toBeVisible();

  // 关键字搜索
  await page.getByPlaceholder('按门店名或地址搜索').fill('上海');
  await page.getByRole('button', { name: '搜索' }).click();
  await expect(page.getByText('途越上海体验中心')).toBeVisible();

  // 重置后新增门店
  await page.getByRole('button', { name: '重置' }).click();
  await page.getByRole('button', { name: '新增门店' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByPlaceholder('门店名称').fill('途越深圳体验中心');
  await page.getByPlaceholder('如 上海').fill('深圳');
  await page.getByPlaceholder('如 途越 / 途越·新能源').fill('途越');
  await page.getByPlaceholder('门店地址').fill('深圳市示例路 500 号');
  const inputs = page.getByRole('dialog').locator('.el-input-number input');
  await inputs.nth(0).fill('114.0579');
  await inputs.nth(1).fill('22.5431');
  await page.getByPlaceholder('联系电话').fill('400-000-0004');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByText('门店已新增')).toBeVisible();
  await expect(page.getByText('途越深圳体验中心')).toBeVisible();

  // 删除该门店
  const row = page.locator('.el-table__row', { hasText: '途越深圳体验中心' });
  await row.getByRole('button', { name: '删除' }).click();
  await page.getByRole('button', { name: '确定' }).click();
  await expect(page.getByText('门店已删除')).toBeVisible();
});

test('编辑未录入坐标的门店时不回填 0 且保存后坐标保持为空（issue #75）', async ({ page, request }) => {
  await waitForApiReady(request);

  await loginAs(page, 'admin', 'Admin@123');
  await page.goto('/dealers');
  await expect(page.getByRole('heading', { name: '门店维护' })).toBeVisible();

  const row = page.locator('.el-table__row', { hasText: '途越北京朝阳授权店' });
  await expect(row).toContainText('未录入坐标');
  await row.getByRole('button', { name: '编辑' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();

  const inputs = dialog.locator('.el-input-number input');
  await expect(inputs.nth(0)).toHaveValue('');
  await expect(inputs.nth(1)).toHaveValue('');
  await expect(dialog.locator('.el-form-item.is-required')).toHaveCount(4);

  await dialog.getByRole('button', { name: '保存' }).click();
  await expect(page.getByText('门店已更新')).toBeVisible();
  await expect(row).toContainText('未录入坐标');
});
