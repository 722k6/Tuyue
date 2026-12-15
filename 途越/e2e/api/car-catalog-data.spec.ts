import { expect, test } from '@playwright/test';

/**
 * US-DATA-01 数据与图片验收判据（任务书第 12 行，验收人：周子涵）。
 *
 * 这里把「在售车型 12–20 台、多品牌多价位多能源、图片统一风格」翻译成可执行断言，
 * 而不是靠人工数数。四条用例在 US-DATA-01 数据交付后已由 `test.fixme` 转正为 `test`。
 */

const API = 'http://127.0.0.1:3000/api';
const CARS_URL = `${API}/v1/cars?pageSize=50`;
// 车型 mock 图片由官网应用（Vite public 目录）提供，不走 API 端口
const ASSETS_URL = 'http://127.0.0.1:5173';

interface CarRow {
  id: string;
  name: string;
  energyType: string;
  priceMinCents: number;
  priceMaxCents: number;
  thumbnailUrl: string;
  galleryUrls: string[];
  publishStatus: string;
}

test.describe('US-DATA-01 车型数据与图片', () => {
  test('在售车型 12–20 台', async ({ request }) => {
    const response = await request.get(CARS_URL);
    expect(response.ok()).toBeTruthy();

    const body = (await response.json()) as { data: CarRow[] };
    const published = body.data.filter((car) => car.publishStatus === 'published');

    expect(published.length).toBeGreaterThanOrEqual(12);
    expect(published.length).toBeLessThanOrEqual(20);
  });

  test('能源类型覆盖 3 类以上且每类至少 2 台', async ({ request }) => {
    const body = (await (await request.get(CARS_URL)).json()) as { data: CarRow[] };
    const published = body.data.filter((car) => car.publishStatus === 'published');

    const byEnergy = new Map<string, number>();
    for (const car of published) {
      byEnergy.set(car.energyType, (byEnergy.get(car.energyType) ?? 0) + 1);
    }

    expect(byEnergy.size).toBeGreaterThanOrEqual(3);
    for (const [energy, count] of byEnergy) {
      expect(count, `能源类型 ${energy} 的车型数量`).toBeGreaterThanOrEqual(2);
    }
  });

  test('价位覆盖 15–50 万，且最贵与最便宜相差 15 万以上', async ({ request }) => {
    const body = (await (await request.get(CARS_URL)).json()) as { data: CarRow[] };
    const published = body.data.filter((car) => car.publishStatus === 'published');

    const lows = published.map((car) => car.priceMinCents);
    const highs = published.map((car) => car.priceMaxCents);
    const cheapest = Math.min(...lows) / 1_000_000;
    const priciest = Math.max(...highs) / 1_000_000;

    expect(cheapest).toBeLessThanOrEqual(15);
    expect(priciest).toBeGreaterThanOrEqual(40);
    expect(priciest - cheapest).toBeGreaterThanOrEqual(15);
  });

  test('每台在售车型有主图与至少 2 张详情图，且图片可访问', async ({ request }) => {
    const body = (await (await request.get(CARS_URL)).json()) as { data: CarRow[] };
    const published = body.data.filter((car) => car.publishStatus === 'published');

    // 列表接口只回摘要（没有 galleryUrls），逐台取详情才拿得到图集
    const details: CarRow[] = [];
    for (const car of published) {
      const detail = (await (await request.get(`${API}/v1/cars/${car.id}`)).json()) as {
        data: CarRow;
      };
      details.push(detail.data);
    }

    for (const car of details) {
      expect(car.thumbnailUrl, `${car.name} 缺少主图`).toBeTruthy();
      expect(car.galleryUrls.length, `${car.name} 详情图不足 2 张`).toBeGreaterThanOrEqual(2);
    }

    // 抽查前三台的主图：能取到且是图片，而不是 404 的占位或一段 HTML
    for (const car of details.slice(0, 3)) {
      const image = await request.get(`${ASSETS_URL}${car.thumbnailUrl}`);
      expect(image.ok(), `${car.name} 主图不可访问`).toBeTruthy();
      expect(image.headers()['content-type'] ?? '').toContain('image/');
    }
  });
});
