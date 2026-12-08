import { expect, test } from '@playwright/test';
import { waitForApiReady } from '../support/wait-for-api';

/**
 * US-AI-02 推荐理由展示的页面级验收（李昱彤）。
 *
 * 单测已经锁住了标签组件的渲染逻辑，这里补的是「真实浏览器里才成立」的三件事：
 * 1. 四个维度固定成四格、顺序不乱（缺一维就少一格，用户会以为车只有三个卖点）；
 * 2. 缺参数的维度显示「待补充」而不是空白或被挤掉；
 * 3. 长文案与 375px 窄屏下标签能换行、不溢出卡片。
 *
 * 断言只看结构与可读性，不校验具体分数与措辞 —— 那些属于服务端规则，
 * 换算法时这些用例应当无需修改照样通过。
 */
const QUERY = '家里两个孩子，预算 20-25 万，想要空间大一点的新能源 SUV';

/** 四维固定顺序：动力 → 能耗 → 空间 → 价格。 */
const DIMENSION_ORDER = ['power', 'consumption', 'space', 'price'];

async function submitQuery(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/ai');
  await expect(page.getByRole('heading', { level: 1, name: 'AI 选车' })).toBeVisible();

  await page.locator('#ai-query').fill(QUERY);
  await page.getByRole('button', { name: '开始推荐' }).click();

  const grid = page.locator('.ai-result__grid');
  await expect(grid).toBeVisible();
  await expect(page.locator('.ai-card').first()).toBeVisible();
}

test.describe('AI 推荐理由展示（US-AI-02）', () => {
  test.beforeEach(async ({ request }) => {
    await waitForApiReady(request);
  });

  test('每张推荐卡片固定渲染 4 个理由位，顺序为 动力→能耗→空间→价格', async ({ page }) => {
    await submitQuery(page);

    const cards = page.locator('.ai-card');
    const count = await cards.count();
    expect(count).toBeGreaterThan(0);

    for (let index = 0; index < count; index += 1) {
      const tags = cards.nth(index).locator('.reason-tag');
      await expect(tags).toHaveCount(4);

      const dimensions = await tags.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('data-dimension')),
      );
      expect(dimensions).toEqual(DIMENSION_ORDER);

      const labels = await tags.locator('.reason-tag__label').allInnerTexts();
      expect(labels).toEqual(['动力', '能耗', '空间', '价格']);
    }
  });

  test('缺参数的维度显示「待补充」，其余维度照常展示', async ({ page }) => {
    await submitQuery(page);

    const missing = page.locator('.reason-tag[data-tone="missing"]');
    // 车型库里燃油车没有油耗参数，能耗这一维必须占位而不是被编出来
    expect(await missing.count()).toBeGreaterThan(0);

    const missingConsumption = missing.filter({
      has: page.locator('[data-dimension="consumption"]'),
    });
    if ((await missingConsumption.count()) > 0) {
      await expect(missingConsumption.first()).toContainText('能耗');
      await expect(missingConsumption.first()).toContainText('待补充');
    }

    // 占位不影响其它维度：至少还有一维是有具体依据的
    const filled = page.locator('.reason-tag:not([data-tone="missing"]) .reason-tag__detail');
    expect(await filled.count()).toBeGreaterThan(0);
  });

  test('长文案允许换行，标签宽度不溢出卡片', async ({ page }) => {
    await submitQuery(page);

    const detail = page.locator('.reason-tag__detail').first();
    const style = await detail.evaluate((node) => {
      const computed = window.getComputedStyle(node);
      return { whiteSpace: computed.whiteSpace, wordBreak: computed.wordBreak };
    });
    expect(style.whiteSpace).toBe('normal');
    expect(style.wordBreak).toBe('break-word');

    const card = page.locator('.ai-card').first();
    const cardBox = await card.boundingBox();
    expect(cardBox).not.toBeNull();

    const tagBoxes = await page
      .locator('.ai-card')
      .first()
      .locator('.reason-tag')
      .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()));

    for (const box of tagBoxes) {
      expect(box.x + box.width).toBeLessThanOrEqual((cardBox?.x ?? 0) + (cardBox?.width ?? 0) + 1);
    }
  });

  test('375px 移动端视口下推荐卡片与四维标签完整可读、不横向溢出', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await submitQuery(page);

    const card = page.locator('.ai-card').first();
    await expect(card).toBeVisible();

    const tags = card.locator('.reason-tag');
    await expect(tags).toHaveCount(4);
    await expect(tags.first()).toBeVisible();

    // 页面不出现横向滚动条，卡片右边界不超出视口
    const hasHorizontalScroll = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalScroll).toBe(false);

    const cardBox = await card.boundingBox();
    expect(cardBox).not.toBeNull();
    expect((cardBox?.x ?? 0) + (cardBox?.width ?? 0)).toBeLessThanOrEqual(375 + 1);
  });
});
