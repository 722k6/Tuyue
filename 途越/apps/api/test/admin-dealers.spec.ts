import type { INestApplication } from '@nestjs/common';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApplication } from '../src/app.js';
import { DealerStore } from '../src/dealer-store.js';
import { adminApi, loginToken } from './support/auth.js';

const validDealer = {
  name: '途越广州体验中心',
  city: '广州',
  brand: '途越',
  address: '广州市示例路 300 号',
  longitude: 113.2644,
  latitude: 23.1291,
  phone: '400-000-0003',
  businessHours: '09:00-20:00',
};

describe('admin dealer API (US-ADM-40)', () => {
  let app: INestApplication;
  let superAdminToken: string;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
    superAdminToken = await loginToken(app, 'superAdmin');
  });

  beforeEach(() => {
    app.get(DealerStore).reset();
  });

  afterAll(async () => app.close());

  it('lists dealers with pagination', async () => {
    const response = await adminApi(app, superAdminToken)
      .get('/api/v1/admin/dealers?page=1&pageSize=10')
      .expect(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.items.length).toBeGreaterThan(0);
    expect(response.body.data.total).toBeGreaterThanOrEqual(response.body.data.items.length);
  });

  it('filters dealers by keyword', async () => {
    const response = await adminApi(app, superAdminToken)
      .get('/api/v1/admin/dealers?keyword=上海')
      .expect(200);
    expect(response.body.data.items.length).toBeGreaterThan(0);
    expect(
      response.body.data.items.every(
        (d: { name: string; address: string }) =>
          d.name.includes('上海') || d.address.includes('上海'),
      ),
    ).toBe(true);
  });

  it('creates a dealer', async () => {
    const response = await adminApi(app, superAdminToken)
      .post('/api/v1/admin/dealers')
      .send(validDealer)
      .expect(201);
    expect(response.body.data.name).toBe('途越广州体验中心');
  });

  it('rejects invalid longitude', async () => {
    const response = await adminApi(app, superAdminToken)
      .post('/api/v1/admin/dealers')
      .send({ ...validDealer, longitude: 200 })
      .expect(400);
    expect(response.body.error.code).toBe('DEALER_VALIDATION_FAILED');
  });

  it('rejects invalid latitude', async () => {
    const response = await adminApi(app, superAdminToken)
      .post('/api/v1/admin/dealers')
      .send({ ...validDealer, latitude: 100 })
      .expect(400);
    expect(response.body.error.code).toBe('DEALER_VALIDATION_FAILED');
  });

  it('creates a dealer without coordinates', async () => {
    const response = await adminApi(app, superAdminToken)
      .post('/api/v1/admin/dealers')
      .send({ ...validDealer, longitude: null, latitude: null })
      .expect(201);
    expect(response.body.data.longitude).toBeNull();
    expect(response.body.data.latitude).toBeNull();
  });

  it('rejects half-filled coordinates', async () => {
    const response = await adminApi(app, superAdminToken)
      .post('/api/v1/admin/dealers')
      .send({ ...validDealer, latitude: null })
      .expect(400);
    expect(response.body.error.code).toBe('DEALER_VALIDATION_FAILED');
  });

  it('rejects empty name', async () => {
    const response = await adminApi(app, superAdminToken)
      .post('/api/v1/admin/dealers')
      .send({ ...validDealer, name: '' })
      .expect(400);
    expect(response.body.error.code).toBe('DEALER_VALIDATION_FAILED');
  });

  it('updates a dealer', async () => {
    const created = await adminApi(app, superAdminToken)
      .post('/api/v1/admin/dealers')
      .send(validDealer)
      .expect(201);
    const id = created.body.data.id as string;
    const updated = await adminApi(app, superAdminToken)
      .put(`/api/v1/admin/dealers/${id}`)
      .send({ ...validDealer, name: '途越广州体验中心（旗舰）' })
      .expect(200);
    expect(updated.body.data.name).toBe('途越广州体验中心（旗舰）');
  });

  it('deletes a dealer', async () => {
    const created = await adminApi(app, superAdminToken)
      .post('/api/v1/admin/dealers')
      .send(validDealer)
      .expect(201);
    const id = created.body.data.id as string;
    await adminApi(app, superAdminToken).delete(`/api/v1/admin/dealers/${id}`).expect(200);
    await adminApi(app, superAdminToken).get(`/api/v1/admin/dealers/${id}`).expect(404);
  });

  it('returns 404 for missing dealer', async () => {
    await adminApi(app, superAdminToken).get('/api/v1/admin/dealers/not-exist').expect(404);
  });
});
