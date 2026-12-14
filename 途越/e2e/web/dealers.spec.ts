import { expect, test } from '@playwright/test';
import { waitForApiReady } from '../support/wait-for-api';

/**
 * 验收标准里的一条硬要求：地图按经纬度定位，且换地图供应商不影响业务页面接口。
 * 这里的断言只依赖 MapProvider 适配层的产出（.mock-map__marker + data-marker-id），
 * 将来把 MockMapProvider 换成高德/腾讯时，这些用例应当无需修改照样通过。
 */
const COORDINATE_PATTERN = /\d+\.\d{4}, \d+\.\d{4}$/;

test.describe('官网经销商查找（US-DLR-01）', () => {
  test.beforeEach(async ({ request }) => {
    await waitForApiReady(request);
  });

  test('有坐标的门店才上地图，缺坐标的门店降级为地址文本', async ({ page }) => {
    await page.goto('/dealers');

    await expect(page.getByRole('heading', { level: 1, name: '经销商' })).toBeVisible();

    const cards = page.locator('.dealer-card');
    await expect(cards.first()).toBeVisible();

    const mappableCards = page.locator('.dealer-card[data-has-coordinate="true"]');
    const markers = page.locator('.mock-map__marker');
    await expect(markers.first()).toBeVisible();
    await expect(markers).toHaveCount(await mappableCards.count());

    // 每个标记都要带经纬度，证明是按坐标渲染而不是按顺序编号
    const count = await markers.count();
    for (let index = 0; index < count; index += 1) {
      await expect(markers.nth(index)).toContainText(COORDINATE_PATTERN);
      await expect(markers.nth(index)).toHaveAttribute('data-longitude', /^\d+\.\d{4}$/);
      await expect(markers.nth(index)).toHaveAttribute('data-latitude', /^\d+\.\d{4}$/);
    }

    // 投影后的位置必须互不重合，否则同城两家店会叠成一个点
    const positions = await markers.evaluateAll((elements) =>
      elements.map(
        (element) => `${(element as HTMLElement).style.left}|${(element as HTMLElement).style.top}`,
      ),
    );
    expect(new Set(positions).size).toBe(positions.length);

    // 缺坐标的门店仍要出现在列表里，只是不给地图标记
    const unmapped = page.locator('.dealer-card[data-has-coordinate="false"]');
    expect(await unmapped.count()).toBeGreaterThan(0);
    await expect(unmapped.first().locator('.dealer-card__fallback')).toHaveText(
      '该门店暂未提供地图坐标，请按地址前往',
    );
  });

  test('点击地图标记与点击门店卡片双向联动', async ({ page }) => {
    await page.goto('/dealers');

    const markers = page.locator('.mock-map__marker');
    const cards = page.locator('.dealer-card');
    await expect(markers.first()).toBeVisible();
    await expect(cards.first()).toBeVisible();

    // ① 点标记 → 对应卡片高亮
    const firstMarker = markers.first();
    const firstId = await firstMarker.getAttribute('data-marker-id');
    expect(firstId).toBeTruthy();

    await firstMarker.click();
    await expect(page.locator(`.dealer-card[data-dealer-id="${firstId}"]`)).toHaveAttribute(
      'data-selected',
      'true',
    );

    // ② 点另一张卡片 → 对应标记聚焦，且同时只有一个聚焦标记
    const secondCard = cards.nth(1);
    const secondId = await secondCard.getAttribute('data-dealer-id');
    expect(secondId).toBeTruthy();

    await secondCard.click();
    await expect(page.locator(`.mock-map__marker[data-marker-id="${secondId}"]`)).toHaveAttribute(
      'data-focused',
      'true',
    );
    await expect(page.locator('.mock-map__marker[data-focused="true"]')).toHaveCount(1);
  });

  test('门店信息完整渲染（名称、地址、电话、营业时间）', async ({ page }) => {
    await page.goto('/dealers');

    const firstCard = page.locator('.dealer-card').first();
    await expect(firstCard).toBeVisible();

    await expect(firstCard.getByRole('heading', { level: 2 })).toHaveText(/\S+/);
    await expect(firstCard.locator('.dealer-card__meta')).toHaveText(/\S+ · \S+/);
    await expect(firstCard.locator('.dealer-card__address')).toHaveText(/\S+/);
  });

  test('有坐标的门店提供一键导航，缺坐标门店只给地址文本', async ({ page }) => {
    await page.goto('/dealers');

    const mapped = page.locator('.dealer-card[data-has-coordinate="true"]');
    await expect(mapped.first()).toBeVisible();
    const navLinks = mapped.locator('.dealer-card__nav');
    await expect(navLinks).toHaveCount(await mapped.count());

    const firstNav = navLinks.first();
    const href = await firstNav.getAttribute('href');
    expect(href).toMatch(/^https:\/\/uri\.amap\.com\/navigation\?/);
    expect(href).toContain('coordinate=gaode');
    expect(href).toContain('mode=car');
    await expect(firstNav).toHaveAttribute('target', '_blank');
    await expect(firstNav).toHaveAttribute('rel', 'noopener noreferrer');

    const unmapped = page.locator('.dealer-card[data-has-coordinate="false"]');
    expect(await unmapped.count()).toBeGreaterThan(0);
    await expect(unmapped.first().locator('.dealer-card__nav')).toHaveCount(0);
  });

  test('电话走 tel: 链接，点一下就能拨号', async ({ page }) => {
    await page.goto('/dealers');

    const phoneLink = page.locator('.dealer-card__phone').first();
    await expect(phoneLink).toBeVisible();

    const phone = (await phoneLink.textContent())?.trim() ?? '';
    expect(phone).toMatch(/^[\d-]+$/);
    await expect(phoneLink).toHaveAttribute('href', `tel:${phone}`);
  });

  test('按城市筛选：结果与地址栏同步，清空后恢复全部门店', async ({ page }) => {
    await page.goto('/dealers');

    const allCards = page.locator('.dealer-card');
    await expect(allCards.first()).toBeVisible();
    const totalBefore = await allCards.count();
    expect(totalBefore).toBeGreaterThan(1);

    await page.locator('select[name="city"]').selectOption('上海');
    await expect(page).toHaveURL(/city=/);

    const cityTags = page.locator('.dealer-card__city');
    // 筛选是异步重取，先等到列表真的换了一批再数，否则并发跑时读到的是旧渲染
    await expect(cityTags.first()).toHaveText('上海');
    const filteredCount = await cityTags.count();
    expect(filteredCount).toBeGreaterThan(0);
    expect(filteredCount).toBeLessThan(totalBefore);
    for (let index = 0; index < filteredCount; index += 1) {
      await expect(cityTags.nth(index)).toHaveText('上海');
    }

    // 地图标记数量必须跟着筛选结果变，不能留下上一轮的门店
    await expect(page.locator('.mock-map__marker')).toHaveCount(filteredCount);

    await page.getByRole('button', { name: '清空筛选' }).click();
    await expect(page).not.toHaveURL(/city=/);
    await expect(page.locator('.dealer-card')).toHaveCount(totalBefore);
  });

  test('按品牌筛选与城市筛选可以叠加', async ({ page }) => {
    await page.goto('/dealers');

    await page.locator('select[name="brand"]').selectOption('途越·新能源');
    await expect(page).toHaveURL(/brand=/);

    const brandTags = page.locator('.dealer-card__brand');
    // 同上：等筛选结果渲染出来再数，避免读到一个还没更新的空列表
    await expect(brandTags.first()).toBeVisible();
    const count = await brandTags.count();
    expect(count).toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      await expect(brandTags.nth(index)).toHaveText('途越·新能源');
    }

    // 城市 + 品牌叠加：只剩上海的新能源门店
    await page.goto('/dealers?city=上海&brand=途越·新能源');
    await expect(page.locator('.dealer-card')).toHaveCount(1);
    await expect(page.locator('.dealer-card__city')).toHaveText('上海');
  });

  test('筛选出空结果时给出空态与返回入口', async ({ page }) => {
    await page.goto('/dealers?city=不存在的城市');

    await expect(page.getByText('没有匹配的门店')).toBeVisible();
    await expect(page.locator('.dealer-card')).toHaveCount(0);

    await page.getByRole('button', { name: '查看全部门店' }).click();
    await expect(page).not.toHaveURL(/city=/);
    await expect(page.locator('.dealer-card').first()).toBeVisible();
  });
});
