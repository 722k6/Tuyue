import { expect, test } from '@playwright/test';
import { waitForApiReady } from '../support/wait-for-api';

test.describe('AI 追问与推荐卡片（US-AI-03 / US-AI-04）', () => {
  test.beforeEach(async ({ page, request }) => {
    await waitForApiReady(request);
    await page.goto('/ai');
    await page.evaluate(() => localStorage.removeItem('tuyue.ai.conversation.v1'));
    await page.reload();
  });

  test('追问会话刷新恢复，推荐卡片可加入对比并跳转详情', async ({ page }) => {
    await page.getByLabel('描述需求或继续追问').fill('想买一台家用 SUV，注重空间');
    await page.getByRole('button', { name: '发送' }).click();

    await expect(page.getByText('匹配度').first()).toBeVisible();
    await page.getByRole('button', { name: '加入对比' }).first().click();
    await expect(page.getByLabel('车型对比栏')).toContainText('对比 1/4');

    await page.getByLabel('描述需求或继续追问').fill('更看重续航，继续推荐');
    await page.getByRole('button', { name: '发送' }).click();
    await expect(page.getByText('更看重续航，继续推荐')).toBeVisible();

    await page.reload();
    await expect(page.getByText('想买一台家用 SUV，注重空间')).toBeVisible();
    await expect(page.getByText('更看重续航，继续推荐')).toBeVisible();

    await page.getByRole('button', { name: '查看详情' }).first().click();
    await expect(page).toHaveURL(/\/cars\/[^/]+$/);
  });
});
