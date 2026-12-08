import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApplication } from '../src/app.js';
import { ConfigStore } from '../src/config-store.js';

interface CarSummaryLite {
  id: string;
  priceMinCents: number;
}

describe('public quote API (US-CFG-01)', () => {
  let app: INestApplication;
  let car: CarSummaryLite;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
    const cars = await request(app.getHttpServer()).get('/api/v1/cars').expect(200);
    car = cars.body.data[0];
  });

  beforeEach(() => {
    app.get(ConfigStore).reset();
  });

  afterAll(async () => app.close());

  it('按选中配置项实时累加，返回后端核算总价', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/configs/quote')
      .send({
        carId: car.id,
        // 星云蓝 300000 + 米色真皮 500000 + 舒适包 800000
        optionIds: ['cfg-color-003', 'cfg-interior-002', 'cfg-package-001'],
      })
      .expect(201);

    expect(response.body.data).toMatchObject({
      carId: car.id,
      basePriceCents: car.priceMinCents,
      optionsPriceCents: 1_600_000,
      totalPriceCents: car.priceMinCents + 1_600_000,
      currency: 'CNY',
    });
  });

  it('重复 optionId 只计一次', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/configs/quote')
      .send({ carId: car.id, optionIds: ['cfg-package-001', 'cfg-package-001'] })
      .expect(201);

    expect(response.body.data.optionsPriceCents).toBe(800_000);
  });

  it('前端传来的金额一律忽略（防篡改）', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/configs/quote')
      .send({
        carId: car.id,
        optionIds: ['cfg-package-001'],
        priceCents: 1,
        totalPriceCents: 1,
      })
      .expect(201);

    expect(response.body.data.optionsPriceCents).toBe(800_000);
    expect(response.body.data.totalPriceCents).toBe(car.priceMinCents + 800_000);
  });

  it('不存在的配置项返回 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/configs/quote')
      .send({ carId: car.id, optionIds: ['no-such-option'] })
      .expect(400);
    expect(response.body.error.code).toBe('QUOTE_OPTION_NOT_FOUND');
  });

  it('缺少 carId 返回 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/configs/quote')
      .send({ optionIds: [] })
      .expect(400);
    expect(response.body.error.code).toBe('QUOTE_CAR_REQUIRED');
  });

  it('车型不存在返回 404', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/configs/quote')
      .send({ carId: 'not-exist', optionIds: [] })
      .expect(404);
  });
});
