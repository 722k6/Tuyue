import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApplication } from '../src/app.js';

describe('Tuyue mock API', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
  });

  afterAll(async () => app.close());

  it('returns a successful health check', async () => {
    const response = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(response.body).toMatchObject({ success: true, data: { status: 'ok' } });
    expect(response.body.requestId).toEqual(expect.any(String));
  });

  it('returns the stable car fixture list', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/cars').expect(200);
    // 只返回已上架车型：ty-legacy-001 初始为已下线，不出现在前台列表里。
    // 默认顺序为推荐位优先、再按权重降序（US-ADM-13）；US-DATA-01 扩充后在售 13 台。
    const ids = response.body.data.map((car: { id: string }) => car.id);
    expect(ids.length).toBeGreaterThanOrEqual(12);
    expect(ids).not.toContain('ty-legacy-001');
    // 权重最高的推荐车型排在最前
    expect(ids[0]).toBe('ty-suv-001');
  });

  it('returns the unified error for an unknown car', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/cars/not-found').expect(404);
    expect(response.body).toEqual({
      success: false,
      error: { code: 'CAR_NOT_FOUND', message: '车型不存在' },
      requestId: expect.any(String),
    });
  });

  it.each(['editor', 'reviewer', 'super_admin'])('mock login returns the %s role', async (role) => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/mock-login')
      .send({ username: `tester_${role}`, role })
      .expect(201);
    expect(response.body.data.user.role).toBe(role);
    expect(response.body.data.accessToken).toContain(role);
  });

  it('publishes OpenAPI JSON', async () => {
    const response = await request(app.getHttpServer()).get('/api/openapi.json').expect(200);
    expect(response.body.info.title).toBe('途越汽车 Mock API');
  });
});
