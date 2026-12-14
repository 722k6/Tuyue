import { expect, test } from '@playwright/test';
import { waitForApiReady } from '../support/wait-for-api';

/**
 * 经销商地图专项（US-MAP-01 地图功能测试）。
 *
 * 开发自测（dealers.spec.ts）守的是交互与筛选；这里补的是「地图数据与合规」这层：
 * 页面在默认模式下不许拉任何第三方地图 SDK / 境外瓦片，点位必须与接口坐标一一对应，
 * 窄屏与接口故障时也不能把地图区搞塌。
 */

const API = 'http://127.0.0.1:3000/api/v1';

/** 境外或需 Key 的地图图源，出现即视为合规红线被踩。 */
const FORBIDDEN_MAP_HOSTS = [
  'map.qq.com',
  'openstreetmap',
  'tile.openstreetmap.org',
  'leaflet',
  'maps.googleapis',
  'mapbox',
  'api.map.baidu.com',
  'webapi.amap.com',
];

test.describe('经销商地图（US-MAP-01）', () => {
  test.beforeEach(async ({ request }) => {
    await waitForApiReady(request);
  });

  test('默认配置下不请求任何第三方地图图源', async ({ page }) => {
    const external: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      const local = url.startsWith('http://localhost') || url.startsWith('http://127.0.0.1');
      if (!local && !url.startsWith('blob:') && !url.startsWith('data:')) external.push(url);
    });

    await page.goto('/dealers');
    await expect(page.locator('.mock-map__marker').first()).toBeVisible();
    await page.waitForTimeout(500);

    const forbidden = external.filter((url) =>
      FORBIDDEN_MAP_HOSTS.some((host) => url.includes(host)),
    );
    expect(
      forbidden,
      `默认模式不应加载地图 SDK / 境外瓦片，实际请求：${forbidden.join(', ')}`,
    ).toEqual([]);
  });

  test('地图点位与接口返回的经纬度一一对应', async ({ page, request }) => {
    const response = await request.get(`${API}/dealers`);
    expect(response.ok()).toBe(true);
    const dealers = (
      (await response.json()) as {
        data: Array<{ id: string; longitude: number | null; latitude: number | null }>;
      }
    ).data;
    const mappable = dealers.filter((item) => item.longitude !== null && item.latitude !== null);
    expect(mappable.length).toBeGreaterThan(0);
    expect(dealers.length - mappable.length).toBeGreaterThan(0);

    await page.goto('/dealers');
    const markers = page.locator('.mock-map__marker');
    await expect(markers).toHaveCount(mappable.length);

    for (const dealer of mappable) {
      const marker = page.locator(`.mock-map__marker[data-marker-id="${dealer.id}"]`);
      await expect(marker).toHaveAttribute('data-longitude', dealer.longitude!.toFixed(4));
      await expect(marker).toHaveAttribute('data-latitude', dealer.latitude!.toFixed(4));
    }

    // 没有坐标的门店绝不能出现在地图上（会被画到几内亚湾）
    for (const dealer of dealers.filter((item) => item.longitude === null)) {
      await expect(page.locator(`.mock-map__marker[data-marker-id="${dealer.id}"]`)).toHaveCount(0);
    }
  });

  test('375px 窄屏下地图与门店卡片不横向溢出，导航入口可点', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/dealers');

    await expect(page.locator('.mock-map__marker').first()).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    const mapHeight = await page.evaluate(() =>
      Math.round(document.querySelector('.dealer-layout__map')!.getBoundingClientRect().height),
    );
    expect(mapHeight).toBeGreaterThanOrEqual(200);

    const mappedCards = page.locator('.dealer-card[data-has-coordinate="true"]');
    const navLinks = page.locator('.dealer-card__nav');
    await expect(navLinks).toHaveCount(await mappedCards.count());

    const href = await navLinks.first().getAttribute('href');
    expect(href).toContain('coordinate=gaode');
    expect(href).toContain('mode=car');
    expect(href).toContain('callnative=1');
    await expect(navLinks.first()).toBeVisible();
  });

  test('门店列表接口失败时给出错误态，恢复后可重试加载', async ({ page }) => {
    await page.route('**/api/v1/dealers**', (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: '{"success":false}' }),
    );

    await page.goto('/dealers');
    await expect(page.getByText('经销商加载失败')).toBeVisible();
    await expect(page.locator('.dealer-card')).toHaveCount(0);
    await expect(page.locator('.mock-map__marker')).toHaveCount(0);

    await page.unroute('**/api/v1/dealers**');
    await page.getByRole('button', { name: '重新加载' }).click();

    await expect(page.locator('.dealer-card').first()).toBeVisible();
    await expect(page.locator('.mock-map__marker').first()).toBeVisible();
  });
});
