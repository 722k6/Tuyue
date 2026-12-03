import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ActivityStore } from '../src/activities/activity-store.js';
import { createApplication } from '../src/app.js';
import { adminApi, loginToken } from './support/auth.js';

const futureDraft = {
  name: '秋季车展',
  coverImageUrl: '/mock/activities/a.webp',
  startsAt: '2099-01-01T00:00:00.000Z',
  endsAt: '2099-02-01T00:00:00.000Z',
  summary: '活动正文用于验证前台渲染。',
  published: true,
};

describe('admin activities API（US-ADM-30）', () => {
  let app: INestApplication;
  let superToken: string;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
    superToken = await loginToken(app, 'superAdmin');
  });

  beforeEach(() => {
    app.get(ActivityStore).reset();
  });

  afterAll(async () => app.close());

  it('创建活动成功并返回状态', async () => {
    const response = await adminApi(app, superToken)
      .post('/api/v1/admin/activities')
      .send(futureDraft)
      .expect(201);

    expect(response.body.data).toMatchObject({
      name: '秋季车展',
      published: true,
      status: 'upcoming',
    });
    expect(response.body.data.id).toEqual(expect.any(String));
  });

  it('起止时间非法（开始>=结束）返回 400', async () => {
    const response = await adminApi(app, superToken)
      .post('/api/v1/admin/activities')
      .send({ ...futureDraft, startsAt: '2099-03-01T00:00:00.000Z', endsAt: '2099-02-01T00:00:00.000Z' })
      .expect(400);

    expect(response.body.error.code).toBe('ACTIVITY_VALIDATION_FAILED');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'endsAt' })]),
    );
  });

  it('编辑回显：更新正文后列表能读到新值', async () => {
    const created = await adminApi(app, superToken)
      .post('/api/v1/admin/activities')
      .send(futureDraft)
      .expect(201);
    const id = created.body.data.id as string;

    await adminApi(app, superToken)
      .put(`/api/v1/admin/activities/${id}`)
      .send({ ...futureDraft, summary: '更新后的活动正文内容。' })
      .expect(200);

    const list = await adminApi(app, superToken).get('/api/v1/admin/activities').expect(200);
    const target = list.body.data.find((item: { id: string }) => item.id === id);
    expect(target.summary).toBe('更新后的活动正文内容。');
  });

  it('已到期活动前台自动下架', async () => {
    const expired = await adminApi(app, superToken)
      .post('/api/v1/admin/activities')
      .send({
        ...futureDraft,
        startsAt: '2020-01-01T00:00:00.000Z',
        endsAt: '2020-02-01T00:00:00.000Z',
      })
      .expect(201);
    expect(expired.body.data.status).toBe('ended');

    const publicList = await request(app.getHttpServer()).get('/api/v1/activities').expect(200);
    const ids = (publicList.body.data as Array<{ id: string }>).map((item) => item.id);
    expect(ids).not.toContain(expired.body.data.id);
  });

  it('正文渲染：进行中的已发布活动出现在前台接口', async () => {
    const created = await adminApi(app, superToken)
      .post('/api/v1/admin/activities')
      .send(futureDraft)
      .expect(201);

    const publicList = await request(app.getHttpServer()).get('/api/v1/activities').expect(200);
    const target = (publicList.body.data as Array<{ id: string; summary: string }>).find(
      (item) => item.id === created.body.data.id,
    );
    expect(target?.summary).toBe('活动正文用于验证前台渲染。');
  });

  it('审核角色无内容编辑权限，创建返回 403', async () => {
    const reviewerToken = await loginToken(app, 'reviewer');
    await adminApi(app, reviewerToken)
      .post('/api/v1/admin/activities')
      .send(futureDraft)
      .expect(403);
  });

  it('未登录访问后台活动接口返回 401', async () => {
    await request(app.getHttpServer()).get('/api/v1/admin/activities').expect(401);
  });
});
