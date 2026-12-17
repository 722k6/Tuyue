import type { INestApplication } from '@nestjs/common';

import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApplication } from '../src/app.js';

/**
 * 回归：issue #101。
 *
 * 种子车型主图是 /mock/cars/*.webp（文件在 apps/web/public/mock），
 * 后台 resolveAssetUrl 会把它拼成 API 主机地址；API 不托管 /mock 时
 * 请求 404，后台车型列表主图全部显示「无图」。
 */
describe('seed car mock assets (issue #101)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
  });

  afterAll(async () => app.close());

  it('serves seed car thumbnails under /mock', async () => {
    const response = await request(app.getHttpServer()).get('/mock/cars/ty-suv-001.webp');
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('image/webp');
  });

  it('returns 404 for missing mock assets instead of HTML', async () => {
    const response = await request(app.getHttpServer()).get('/mock/cars/not-exist.webp');
    expect(response.status).toBe(404);
  });
});
