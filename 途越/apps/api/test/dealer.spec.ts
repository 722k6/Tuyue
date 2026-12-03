import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApplication } from '../src/app.js';

describe('dealer API (US-DLR-01)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
  });

  afterAll(async () => app.close());

  it('exposes city and brand options for the filter bar', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/dealers/filters').expect(200);

    expect(response.body.success).toBe(true);
    const { cities, brands } = response.body.data as { cities: string[]; brands: string[] };
    expect(cities.length).toBeGreaterThan(1);
    // 去重后按中文排序，前端下拉直接渲染即可
    expect(cities).toEqual([...new Set(cities)]);
    expect(brands).toEqual([...new Set(brands)]);
    expect(brands).toContain('途越');
  });

  it('filters dealers by city and by brand', async () => {
    const shanghai = await request(app.getHttpServer())
      .get('/api/v1/dealers?city=上海')
      .expect(200);
    expect(shanghai.body.data.length).toBeGreaterThan(0);
    expect(
      (shanghai.body.data as Array<{ city: string }>).every((dealer) => dealer.city === '上海'),
    ).toBe(true);

    const electric = await request(app.getHttpServer())
      .get('/api/v1/dealers?brand=途越·新能源')
      .expect(200);
    expect(electric.body.data.length).toBeGreaterThan(0);
    expect(
      (electric.body.data as Array<{ brand: string }>).every(
        (dealer) => dealer.brand === '途越·新能源',
      ),
    ).toBe(true);
  });

  it('treats an empty filter as "no filter" instead of returning zero rows', async () => {
    const all = await request(app.getHttpServer()).get('/api/v1/dealers').expect(200);
    const empties = await request(app.getHttpServer())
      .get('/api/v1/dealers?city=&brand=')
      .expect(200);

    expect(empties.body.data).toHaveLength(all.body.data.length);
  });

  it('returns an empty list for a city without dealers', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/dealers?city=不存在的城市')
      .expect(200);

    expect(response.body.data).toEqual([]);
  });

  it('keeps dealers without coordinates in the list so the front end can degrade to address text', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/dealers').expect(200);
    const dealers = response.body.data as Array<{ longitude: number | null; latitude: number | null }>;

    expect(dealers.some((dealer) => dealer.longitude === null || dealer.latitude === null)).toBe(
      true,
    );
    // 有坐标的门店必须是成对出现的数字，否则地图会画到 (0,0)
    for (const dealer of dealers) {
      expect(dealer.longitude === null).toBe(dealer.latitude === null);
    }
  });
});
