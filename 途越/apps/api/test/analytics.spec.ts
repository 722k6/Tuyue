import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApplication } from '../src/app.js';

describe('analytics API', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
  });

  afterAll(async () => app.close());

  it('returns dashboard metrics in the unified envelope', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/analytics/dashboard')
      .expect(200);

    expect(response.body.success).toBe(true);
    // 默认区间是近 7 天：趋势点与区间天数一一对应
    expect(response.body.data.range).toBe('7d');
    expect(response.body.data.trend).toHaveLength(7);
    expect(response.body.data.totalVisits).toBeGreaterThan(0);
    expect(response.body.data.uniqueVisitors).toBeGreaterThan(0);
    expect(response.body.data.uniqueVisitors).toBeLessThan(response.body.data.totalVisits);
    // PRD 3.2.5：热门车型 TOP，最多 10 条
    expect(response.body.data.popularCars.length).toBeGreaterThan(0);
    expect(response.body.data.popularCars.length).toBeLessThanOrEqual(10);
    expect(response.body.data.popularCars[0]).toMatchObject({
      carId: expect.any(String),
      name: expect.any(String),
      views: expect.any(Number),
    });
    expect(response.body.requestId).toEqual(expect.any(String));
  });

  it('returns the previous window so the board can show a period-over-period delta', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/analytics/dashboard?range=7d')
      .expect(200);

    const { comparison, periodStart, trend } = response.body.data;
    expect(comparison).toMatchObject({
      periodStart: expect.any(String),
      periodEnd: expect.any(String),
      totalVisits: expect.any(Number),
      aiUsageCount: expect.any(Number),
      comparisonCount: expect.any(Number),
      activityImpressions: expect.any(Number),
    });
    // 上一周期紧贴当前周期的前一天，不能和当前周期重叠
    expect(comparison.periodEnd < periodStart).toBe(true);
    expect(comparison.totalVisits).toBeGreaterThan(0);
    // 环比需要真实波动：四项指标如果都等于 PV 的固定比例，四张卡的百分比会一模一样
    const ratios = [comparison.aiUsageCount, comparison.comparisonCount, comparison.activityImpressions]
      .map((value: number) => Number((value / comparison.totalVisits).toFixed(4)));
    expect(new Set(ratios).size).toBeGreaterThan(1);
    expect(trend).toHaveLength(7);
  });

  it('aggregates a longer period for the 30d and 90d ranges', async () => {
    const day = await request(app.getHttpServer())
      .get('/api/v1/analytics/dashboard?range=7d')
      .expect(200);
    const month = await request(app.getHttpServer())
      .get('/api/v1/analytics/dashboard?range=30d')
      .expect(200);
    const quarter = await request(app.getHttpServer())
      .get('/api/v1/analytics/dashboard?range=90d')
      .expect(200);

    expect(month.body.data.trend).toHaveLength(30);
    expect(quarter.body.data.trend).toHaveLength(90);
    // 区间越长浏览量越大，顺带守住「没有把区间参数丢掉、直接返回同一份快照」
    expect(month.body.data.totalVisits).toBeGreaterThan(day.body.data.totalVisits);
    expect(quarter.body.data.totalVisits).toBeGreaterThan(month.body.data.totalVisits);
    expect(quarter.body.data.periodStart < day.body.data.periodStart).toBe(true);
  });

  it('rejects an unsupported range', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/analytics/dashboard?range=1y')
      .expect(400);

    expect(response.body.error.code).toBe('INVALID_RANGE');
  });

  it('accepts a tracking event', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/analytics/events')
      .send({ name: 'page_view', properties: { page: 'dealers' } })
      .expect(201);

    expect(response.body.data).toEqual({ accepted: true });
  });

  it('rejects an event without a name', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/analytics/events')
      .send({})
      .expect(400);

    expect(response.body.error.code).toBe('INVALID_EVENT');
  });
});
