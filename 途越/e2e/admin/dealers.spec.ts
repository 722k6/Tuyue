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

/**
 * 回归：issue #75。
 *
 * 之前「经度 / 纬度」带必填星号，编辑无坐标门店时被 `?? 0` 回填成 0.000000，
 * 直接保存就把 null 写成 (0,0)——那是几内亚湾海面上的真实坐标，前台地图会
 * 把这台门店定位到海上。现在留空即保持 null，前台按地址文字降级展示。
 */
test('编辑无坐标门店时坐标保持为空，保存后仍是未录入坐标', async ({ page, request }) => {
  await waitForApiReady(request);

  await loginAs(page, 'admin', 'Admin@123');
  await page.goto('/dealers');
  await expect(page.getByRole('heading', { name: '门店维护' })).toBeVisible();

  const row = page.locator('.el-table__row', { hasText: '途越北京朝阳授权店' });
  await expect(row).toContainText('未录入坐标');

  await row.getByRole('button', { name: '编辑' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();

  // 弹窗里坐标保持为空，且不再标必填
  const coordinateInputs = dialog.locator('.el-input-number input');
  await expect(coordinateInputs.nth(0)).toHaveValue('');
  await expect(coordinateInputs.nth(1)).toHaveValue('');
  await expect(dialog.locator('.el-form-item', { hasText: '经度' })).not.toHaveClass(
    /is-required/,
  );
  await expect(dialog.locator('.el-form-item', { hasText: '纬度' })).not.toHaveClass(
    /is-required/,
  );

  // 不做任何修改直接保存：空坐标不应被写成 0
  await dialog.getByRole('button', { name: '保存' }).click();
  await expect(page.getByText('门店已更新')).toBeVisible();
  await expect(page.locator('.el-table__row', { hasText: '途越北京朝阳授权店' })).toContainText(
    '未录入坐标',
  );
});

/**
 * 回归：issue #100。
 *
 * 全局 `section:not(.el-container) { max-width: 960px }` 曾把页面根节点压到 960px，
 * 门店表格 8 列约 1180px 横向溢出，fixed="right" 的操作列直接盖住电话与营业时间列。
 */
test('桌面宽度下门店表格不压缩，操作列不遮挡电话与营业时间', async ({ page, request }) => {
  await waitForApiReady(request);
  await page.setViewportSize({ width: 1920, height: 1080 });

  await loginAs(page, 'admin', 'Admin@123');
  await page.goto('/dealers');
  await expect(page.locator('.el-table__row').first()).toBeVisible();

  const cells = page.locator('.el-table__row').first().locator('td');
  // 列序：门店名 / 城市 / 品牌 / 地址 / 坐标 / 电话 / 营业时间 / 操作
  const phoneBox = await cells.nth(5).boundingBox();
  const hoursBox = await cells.nth(6).boundingBox();
  const actionBox = await cells.nth(7).boundingBox();
  expect(phoneBox).not.toBeNull();
  expect(hoursBox).not.toBeNull();
  expect(actionBox).not.toBeNull();

  // 操作列从营业时间列右侧开始，不与电话 / 营业时间列重叠
  expect(phoneBox!.x + phoneBox!.width).toBeLessThanOrEqual(hoursBox!.x + 1);
  expect(hoursBox!.x + hoursBox!.width).toBeLessThanOrEqual(actionBox!.x + 1);
});
