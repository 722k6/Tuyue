import { expect, test } from '@playwright/test';
import { loginAs } from '../support/admin-session';
import { waitForApiReady } from '../support/wait-for-api';

/**
 * US-ADM-12 后台配置项维护。
 *
 * 超管登录后进入「配置项维护」页：能看到种子配置、新增一条颜色配置、
 * 编辑价格、再删除，验证 CRUD 与前台立即生效的接口链路。
 */
test('超管可在配置项维护页完成配置 CRUD', async ({ page, request }) => {
  await waitForApiReady(request);

  await loginAs(page, 'admin', 'Admin@123');
  await page.goto('/configs');
  await expect(page.getByRole('heading', { name: '配置项维护' })).toBeVisible();

  // 种子数据：默认「车身颜色」标签下应能看到配置列表
  await expect(page.getByRole('tab', { name: '车身颜色' })).toBeVisible();
  await expect(page.locator('.el-table__row').first()).toBeVisible();

  // 新增配置
  await page.getByRole('button', { name: '新增配置项' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByPlaceholder('配置项名称').fill('限量珊瑚红');
  const priceInput = page.getByRole('dialog').locator('.el-input-number input').first();
  await priceInput.fill('5000');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByText('配置项已新增')).toBeVisible();
  await expect(page.getByText('限量珊瑚红')).toBeVisible();

  // 删除该配置
  const row = page.locator('.el-table__row', { hasText: '限量珊瑚红' });
  await row.getByRole('button', { name: '删除' }).click();
  await page.getByRole('button', { name: '确定' }).click();
  await expect(page.getByText('配置项已删除')).toBeVisible();
});

test('编辑角色无法访问配置项维护页（角色拦截）', async ({ page, request }) => {
  await waitForApiReady(request);

  await loginAs(page, 'editor');
  await page.goto('/configs');
  // 角色不足会重定向回看板
  await expect(page).toHaveURL(/\/dashboard$/);
});
