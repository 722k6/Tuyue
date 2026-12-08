import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApplication } from '../src/app.js';
import { carRepository } from '../src/car-repository.js';

const VISITOR_HEADER = { 'x-visitor-id': 'visitor-ai-001' };

describe('US-AI-01 自然语言选车推荐', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
  });

  afterAll(async () => app.close());

  beforeEach(() => carRepository.reset());

  it('未带访客标识时返回 401', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ai/recommend')
      .send({ query: '家用 SUV' })
      .expect(401);
    expect(response.body.error.code).toBe('VISITOR_LOGIN_REQUIRED');
  });

  it('按自然语言需求与预算返回在售车型', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ai/recommend')
      .set(VISITOR_HEADER)
      .send({ query: '家用 SUV，预算 25 万' })
      .expect(200);

    const data = response.body.data;
    expect(data.provider).toBe('rule');
    expect(data.degraded).toBe(false);
    expect(data.items.length).toBeGreaterThan(0);
    expect(data.items.length).toBeLessThanOrEqual(3);
    expect(data.items[0].car.bodyStyle).toBe('suv');
    for (const item of data.items) {
      expect(item.car.publishStatus).toBe('published');
      expect(item.score).toBeGreaterThan(0);
    }
  });

  it('结构化预算优先于自然语言里的金额', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ai/recommend')
      .set(VISITOR_HEADER)
      .send({ query: '推荐一款 40 万的车', budgetMaxCents: 24_000_000 })
      .expect(200);

    const items = response.body.data.items;
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.car.priceMinCents).toBeLessThanOrEqual(24_000_000);
    }
  });

  it('能源类型明确时只返回对应能源的在售车型', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ai/recommend')
      .set(VISITOR_HEADER)
      .send({ query: '想买一台纯电车' })
      .expect(200);

    const items = response.body.data.items;
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.car.energyType).toBe('electric');
    }
  });

  it('无匹配车型时返回空列表并如实说明', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ai/recommend')
      .set(VISITOR_HEADER)
      .send({ query: '纯电 MPV，10 万以内' })
      .expect(200);

    expect(response.body.data.items).toHaveLength(0);
    expect(response.body.data.message).toContain('没有找到');
  });

  it('已下架车型不会出现在推荐结果里', async () => {
    // 途越启程是唯一的燃油轿车且价格区间命中，但它已下架，结果应为空。
    const response = await request(app.getHttpServer())
      .post('/api/v1/ai/recommend')
      .set(VISITOR_HEADER)
      .send({ query: '燃油轿车，15 万以内' })
      .expect(200);

    expect(response.body.data.items).toHaveLength(0);
  });

  it('空需求返回 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ai/recommend')
      .set(VISITOR_HEADER)
      .send({ query: '   ' })
      .expect(400);
    expect(response.body.error.code).toBe('INVALID_AI_REQUEST');
  });

  it('超长需求返回 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ai/recommend')
      .set(VISITOR_HEADER)
      .send({ query: '长'.repeat(201) })
      .expect(400);
    expect(response.body.error.message).toContain('200');
  });

  it('预算下限高于上限返回 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ai/recommend')
      .set(VISITOR_HEADER)
      .send({ query: 'SUV', budgetMinCents: 30_000_000, budgetMaxCents: 20_000_000 })
      .expect(400);
    expect(response.body.error.code).toBe('INVALID_AI_REQUEST');
  });

  it('访客标识也可以放在请求体里', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/ai/recommend')
      .send({ query: 'SUV', visitorId: 'visitor-ai-002' })
      .expect(200);
  });

  // US-AI-02：接口必须把四维理由带出来，前台只管渲染，不再自己拼文案。
  it('推荐结果带有四维理由标签', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ai/recommend')
      .set(VISITOR_HEADER)
      .send({ query: '纯电车，预算 30 万' })
      .expect(200);

    const items = response.body.data.items as Array<{
      reasons?: Array<{ dimension: string; label: string; detail: string; score: number }>;
    }>;
    expect(items.length).toBeGreaterThan(0);

    for (const item of items) {
      expect(Array.isArray(item.reasons)).toBe(true);
      const reasons = item.reasons ?? [];
      const dimensions = reasons.map((reason) => reason.dimension);
      // 顺序固定：动力 → 能耗 → 空间 → 价格；缺参数时该维直接不出现。
      expect(dimensions).toEqual(
        ['power', 'consumption', 'space', 'price'].filter((dimension) =>
          dimensions.includes(dimension),
        ),
      );
      expect(dimensions).toContain('price');
      for (const reason of reasons) {
        expect(reason.label.length).toBeGreaterThan(0);
        expect(reason.detail).not.toMatch(/NaN|undefined/);
        expect(reason.score).toBeGreaterThan(0);
        expect(reason.score).toBeLessThanOrEqual(100);
      }
    }
  });
});
