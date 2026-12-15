import { expect, test } from '@playwright/test';
import { loginAs, loginToken } from '../support/admin-session';
import { waitForApiReady } from '../support/wait-for-api';

const API_BASE = 'http://127.0.0.1:3000/api';

interface AdminCarRow {
  id: string;
  name: string;
  sortWeight: number;
  recommended: boolean;
  updatedAt: string;
}

/**
 * US-ADM-13：后台车型列表的权重与推荐位维护。
 * 覆盖三个验收点：排序生效、推荐位开关、并发编辑冲突提示。
 *
 * 文件内串行执行：三条用例改的都是同一份内存数据（权重/推荐位/版本时间），
 * 并行跑会互相把对方的 updatedAt 顶掉，先提交的那条会收到莫名其妙的 409。
 */
test.describe.configure({ mode: 'serial' });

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

    const weights = () =>
      page
        .locator('.el-table__row .el-input-number input')
        .evaluateAll((nodes) => nodes.map((node) => Number((node as HTMLInputElement).value)));

    await page.locator('.el-table__header th', { hasText: '权重' }).click();

    /*
     * 只断言「升序」本身，不写死某个数值：后台用例是并行跑的，别的用例可能刚
     * 新建一台权重更小的车型，把「第一行必须是 20」这种断言带崩。
     */
    await expect
      .poll(async () => {
        const values = await weights();
        return values.length > 0 && values.every((value, index) => index === 0 || values[index - 1]! <= value);
      })
      .toBe(true);
  });

  test('并发编辑：他人先改过时提示冲突，而不是静默覆盖', async ({ page, request }) => {
    await page.goto('/cars');
    // 后台列表按更新时间倒序、每页 10 条；US-DATA-01 扩充后「途越云境」落到第 2 页，
    // 先搜索把目标车型筛出来。
    await page.getByPlaceholder('搜索车型名称 / 系列 / 卖点').fill('途越云境');
    await page.getByRole('button', { name: '查询' }).click();
    /*
     * 固定用「途越云境」这一行，不和上面「切换推荐位」用例抢第一行，
     * 也不碰 car-publish.spec.ts 正在上下架的「途越启程」。
     */
    const targetRow = page.locator('.el-table__row', { hasText: '途越云境' }).first();
    await expect(targetRow).toBeVisible();

    // 页面渲染出来的这一行，就是访客手里的版本
    const rowName = (await targetRow.locator('.car-name').textContent())?.trim() ?? '';

    const token = await loginToken(request);
    const headers = { Authorization: `Bearer ${token}` };
    const listResponse = await request.get(
      `${API_BASE}/v1/admin/cars/search?page=1&pageSize=100`,
      { headers },
    );
    expect(listResponse.ok()).toBeTruthy();
    const list = (await listResponse.json()) as { data: { items: AdminCarRow[] } };
    const snapshot = list.data.items.find((item) => item.name === rowName);
    expect(snapshot, `列表里找不到车型 ${rowName}`).toBeTruthy();

    // 另一位管理员在这期间保存了同一台车：服务端版本时间因此前进
    const saved = await request.patch(`${API_BASE}/v1/admin/cars/${snapshot!.id}/ranking`, {
      headers,
      data: {
        sortWeight: snapshot!.sortWeight,
        recommended: !snapshot!.recommended,
        expectedUpdatedAt: snapshot!.updatedAt,
      },
    });
    expect(saved.ok()).toBeTruthy();
    const latest = ((await saved.json()) as { data: AdminCarRow }).data;
    expect(latest.updatedAt).not.toBe(snapshot!.updatedAt);

    // 页面仍拿旧版本时间提交，应被 409 拦下并提示冲突
    await targetRow.locator('.el-switch').click();

    const conflictBox = page.locator('.el-message-box');
    await expect(conflictBox).toBeVisible();
    await expect(conflictBox.locator('.el-message-box__title')).toHaveText('保存冲突');
    await expect(conflictBox).toContainText('该车型已被他人修改');

    await conflictBox.getByRole('button', { name: '确定' }).click();

    // 还原推荐位，避免污染其他用例
    const freshResponse = await request.get(
      `${API_BASE}/v1/admin/cars/search?page=1&pageSize=100`,
      { headers },
    );
    const fresh = ((await freshResponse.json()) as { data: { items: AdminCarRow[] } }).data.items.find(
      (item) => item.id === snapshot!.id,
    );
    if (fresh) {
      await request.patch(`${API_BASE}/v1/admin/cars/${fresh.id}/ranking`, {
        headers,
        data: {
          sortWeight: fresh.sortWeight,
          recommended: snapshot!.recommended,
          expectedUpdatedAt: fresh.updatedAt,
        },
      });
    }
  });
});
