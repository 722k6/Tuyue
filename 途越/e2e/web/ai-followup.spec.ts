import { expect, test } from '@playwright/test';
import { waitForApiReady } from '../support/wait-for-api';

const INPUT_LABEL = '描述需求或继续追问';
const STORAGE_KEY = 'tuyue.ai.conversation.v1';

interface CapturedFollowup {
  history: { role: string; content: string }[];
  conversationId?: string;
}

/**
 * US-AI-03 的验收点是「追问输入框+会话气泡 / 携带最近 5 轮上下文 / 刷新后恢复」。
 * 组件单测已锁住 store 的裁剪逻辑，这里验证真实浏览器里的三件事：
 * 空输入被本地拦掉、连续追问时请求体确实只带最近 10 条消息、刷新后会话仍在。
 */
test.describe('US-AI-03 推荐结果追问', () => {
  let followups: CapturedFollowup[] = [];

  test.beforeEach(async ({ page, request }) => {
    followups = [];
    page.on('request', (req) => {
      if (req.method() !== 'POST' || !req.url().includes('/api/v1/ai/followup')) return;
      const raw = req.postData();
      if (!raw) return;
      try {
        followups.push(JSON.parse(raw) as CapturedFollowup);
      } catch {
        followups.push({ history: [] });
      }
    });
    await waitForApiReady(request);
    await page.goto('/ai');
    await page.evaluate((key) => localStorage.removeItem(key), STORAGE_KEY);
    await page.reload();
  });

  test('追问输入框存在，用户与 AI 消息按角色分气泡展示', async ({ page }) => {
    const input = page.getByLabel(INPUT_LABEL);
    const send = page.getByRole('button', { name: '发送' });
    await expect(input).toBeVisible();
    await expect(send).toBeVisible();

    await input.fill('预算 25 万，家用 SUV，注重空间');
    await send.click();

    await expect(page.locator('.message--user').first()).toContainText('预算 25 万');
    await expect(page.locator('.message--assistant').first()).toBeVisible();
    // 用户气泡与 AI 气泡底色不同，视觉上分得开
    await expect(page.locator('.message--user .message__content').first()).toHaveCSS(
      'background-color',
      'rgb(22, 50, 74)',
    );
    await expect(page.locator('.message--assistant .message__content').first()).not.toHaveCSS(
      'background-color',
      'rgb(22, 50, 74)',
    );
  });

  test('空输入与纯空格点击发送不发任何请求', async ({ page }) => {
    const input = page.getByLabel(INPUT_LABEL);
    const send = page.getByRole('button', { name: '发送' });

    await expect(send).toBeDisabled();
    await input.fill('   ');
    await expect(send).toBeDisabled();
    await input.press('Control+Enter');
    await page.waitForTimeout(600);

    expect(followups).toHaveLength(0);
    await expect(page.locator('.message')).toHaveCount(0);
  });

  test('连续追问 6 轮仍在进行，且请求只携带最近 10 条消息', async ({ page }) => {
    const input = page.getByLabel(INPUT_LABEL);
    const send = page.getByRole('button', { name: '发送' });

    await input.fill('想买一台家用 SUV，预算 25 万');
    await send.click();
    await expect(page.locator('.message--assistant')).toHaveCount(1);

    for (let round = 1; round <= 6; round += 1) {
      await input.fill(`追问 ${round}：再便宜一点`);
      await send.click();
      // 每轮追问后：用户气泡 +1、AI 气泡 +1，说明本轮确实拿到了回答
      await expect(page.locator('.message--assistant')).toHaveCount(round + 1);
    }

    expect(followups).toHaveLength(6);
    expect(followups[0]?.history).toHaveLength(2);
    // 第 6 次追问前已有 12 条消息，请求体只带最近 10 条（即最近 5 轮）
    expect(followups[5]?.history).toHaveLength(10);
    expect(followups[5]?.history[0]?.content).toBe('追问 1：再便宜一点');
    expect(followups[5]?.history.some((turn) => turn.content.includes('想买一台家用 SUV'))).toBe(
      false,
    );
    // 首问走 /recommend 不产生会话编号，第一次追问由服务端下发，之后每轮复用
    expect(followups[0]?.conversationId).toBeUndefined();
    expect(followups[1]?.conversationId).toBeTruthy();
    expect(followups[5]?.conversationId).toBe(followups[1]?.conversationId);
  });

  test('刷新后会话恢复，清空会话后本地缓存一并清除', async ({ page }) => {
    const input = page.getByLabel(INPUT_LABEL);
    const send = page.getByRole('button', { name: '发送' });

    await input.fill('想买一台家用 SUV，注重空间');
    await send.click();
    await expect(page.locator('.message--assistant')).toHaveCount(1);
    await input.fill('更看重续航，继续推荐');
    await send.click();
    await expect(page.locator('.message--assistant')).toHaveCount(2);

    await page.reload();
    await expect(page.getByText('想买一台家用 SUV，注重空间')).toBeVisible();
    await expect(page.getByText('更看重续航，继续推荐')).toBeVisible();
    await expect(page.locator('.message--assistant')).toHaveCount(2);

    await page.getByRole('button', { name: '清空会话' }).click();
    await expect(page.locator('.message')).toHaveCount(0);
    expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBeNull();
  });
});
