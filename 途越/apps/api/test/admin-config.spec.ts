import type { INestApplication } from '@nestjs/common';
import { AppConfigType } from '@tuyue/contracts';
import request from 'supertest';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApplication } from '../src/app.js';
import { ConfigStore } from '../src/config-store.js';
import { adminApi, loginToken } from './support/auth.js';

const validConfig = {
  type: AppConfigType.COLOR,
  name: '远山青',
  priceCents: 200000,
  sortOrder: 9,
};

describe('admin config API (US-ADM-12)', () => {
  let app: INestApplication;
  let superAdminToken: string;
  let editorToken: string;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
    superAdminToken = await loginToken(app, 'superAdmin');
    editorToken = await loginToken(app, 'editor');
  });

  beforeEach(() => {
    app.get(ConfigStore).reset();
  });

  afterAll(async () => app.close());

  it('lists configs with default seed', async () => {
    const response = await adminApi(app, superAdminToken).get('/api/v1/admin/configs').expect(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.length).toBeGreaterThan(0);
    expect(response.body.data.every((item: { type: string }) => !!item.type)).toBe(true);
  });

  it('filters configs by type', async () => {
    const response = await adminApi(app, superAdminToken)
      .get(`/api/v1/admin/configs?type=${AppConfigType.PACKAGE}`)
      .expect(200);
    expect(
      response.body.data.every((item: { type: string }) => item.type === AppConfigType.PACKAGE),
    ).toBe(true);
  });

  it('rejects invalid type filter', async () => {
    await adminApi(app, superAdminToken).get('/api/v1/admin/configs?type=bad').expect(400);
  });

  it('super admin can create a config', async () => {
    const response = await adminApi(app, superAdminToken)
      .post('/api/v1/admin/configs')
      .send(validConfig)
      .expect(201);
    expect(response.body.data.name).toBe('远山青');
    expect(response.body.data.priceCents).toBe(200000);
  });

  it('editor cannot create a config (403 forbidden role)', async () => {
    const response = await adminApi(app, editorToken)
      .post('/api/v1/admin/configs')
      .send(validConfig)
      .expect(403);
    expect(response.body.error.code).toBe('FORBIDDEN_ROLE');
  });

  it('rejects empty price', async () => {
    const response = await adminApi(app, superAdminToken)
      .post('/api/v1/admin/configs')
      .send({ type: AppConfigType.COLOR, name: '测试色', priceCents: undefined })
      .expect(400);
    expect(response.body.error.code).toBe('CONFIG_VALIDATION_FAILED');
  });

  it('rejects empty name', async () => {
    const response = await adminApi(app, superAdminToken)
      .post('/api/v1/admin/configs')
      .send({ type: AppConfigType.COLOR, name: '', priceCents: 0 })
      .expect(400);
    expect(response.body.error.code).toBe('CONFIG_VALIDATION_FAILED');
  });

  it('super admin can update a config', async () => {
    const created = await adminApi(app, superAdminToken)
      .post('/api/v1/admin/configs')
      .send(validConfig)
      .expect(201);
    const id = created.body.data.id as string;
    const updated = await adminApi(app, superAdminToken)
      .put(`/api/v1/admin/configs/${id}`)
      .send({ ...validConfig, name: '远山青改', priceCents: 300000 })
      .expect(200);
    expect(updated.body.data.name).toBe('远山青改');
    expect(updated.body.data.priceCents).toBe(300000);
  });

  it('super admin can delete a config', async () => {
    const created = await adminApi(app, superAdminToken)
      .post('/api/v1/admin/configs')
      .send(validConfig)
      .expect(201);
    const id = created.body.data.id as string;
    await adminApi(app, superAdminToken).delete(`/api/v1/admin/configs/${id}`).expect(200);
    await adminApi(app, superAdminToken).get(`/api/v1/admin/configs/${id}`).expect(404);
  });

  it('returns 404 for missing config', async () => {
    await adminApi(app, superAdminToken).get('/api/v1/admin/configs/not-exist').expect(404);
  });
});

describe('public config API (US-CFG-01 前台读取)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
  });

  beforeEach(() => {
    app.get(ConfigStore).reset();
  });

  afterAll(async () => app.close());

  it('前台无需登录即可读取配置', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/configs').expect(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.length).toBeGreaterThan(0);
  });
});
