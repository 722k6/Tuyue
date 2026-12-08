import type { INestApplication } from '@nestjs/common';
import type { ActivityDto } from '@tuyue/contracts';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ActivityStore } from '../src/activities/activity-store.js';
import { createApplication } from '../src/app.js';

const ongoing: ActivityDto = {
  id: 'act-ongoing',
  name: '进行中活动',
  coverImageUrl: '/mock/activities/a.webp',
  startsAt: '2020-01-01T00:00:00.000Z',
  endsAt: '2099-12-31T00:00:00.000Z',
  summary: '进行中的活动正文。',
  published: true,
};

const ended: ActivityDto = {
  id: 'act-ended',
  name: '已结束活动',
  coverImageUrl: '/mock/activities/b.webp',
  startsAt: '2019-01-01T00:00:00.000Z',
  endsAt: '2020-01-01T00:00:00.000Z',
  summary: '已结束的活动正文。',
  published: true,
};

const draft: ActivityDto = {
  id: 'act-draft',
  name: '未发布活动',
  coverImageUrl: '/mock/activities/c.webp',
  startsAt: '2020-01-01T00:00:00.000Z',
  endsAt: '2099-12-31T00:00:00.000Z',
  summary: '未发布的活动。',
  published: false,
};

describe('public activities API (US-ACT-01)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
  });

  beforeEach(() => {
    app.get(ActivityStore).reset([ongoing, ended, draft]);
  });

  afterAll(async () => app.close());

  it('默认只返回未到期的已发布活动', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/activities').expect(200);
    const ids = (response.body.data as ActivityDto[]).map((item) => item.id);
    expect(ids).toContain(ongoing.id);
    expect(ids).not.toContain(ended.id);
    expect(ids).not.toContain(draft.id);
  });

  it('includeEnded=true 时带上已结束活动，仍排除未发布', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/activities?includeEnded=true')
      .expect(200);
    const ids = (response.body.data as ActivityDto[]).map((item) => item.id);
    expect(ids).toContain(ongoing.id);
    expect(ids).toContain(ended.id);
    expect(ids).not.toContain(draft.id);
  });

  it('已结束活动详情仍可查看', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/activities/${ended.id}`)
      .expect(200);
    expect(response.body.data).toMatchObject({ id: ended.id, name: ended.name });
  });

  it('未发布活动详情返回 404', async () => {
    await request(app.getHttpServer()).get(`/api/v1/activities/${draft.id}`).expect(404);
  });

  it('不存在的活动详情返回 404', async () => {
    await request(app.getHttpServer()).get('/api/v1/activities/not-exist').expect(404);
  });
});
