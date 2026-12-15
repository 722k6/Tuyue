import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ActivityStore } from '../src/activities/activity-store.js';
import { createApplication } from '../src/app.js';
import { adminApi, loginToken } from './support/auth.js';

const bannerDraft = {
  name: '首页冬季活动',
  coverImageUrl: '/mock/cover.webp',
  startsAt: '2026-12-01T00:00:00.000Z',
  endsAt: '2099-01-01T00:00:00.000Z',
  summary: '首页 banner 活动正文。',
  published: true,
  showOnHomeBanner: true,
  bannerImageUrl: '/static/uploads/banner.webp',
  bannerLink: '/activities/activity-winter',
  bannerOrder: 2,
};

describe('US-ADM-31 首页 banner 配置', () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
    token = await loginToken(app, 'superAdmin');
  });
  beforeEach(() => app.get(ActivityStore).reset([]));
  afterAll(async () => app.close());

  it('前台只返回已发布 banner 并按顺序升序排列', async () => {
    await adminApi(app, token).post('/api/v1/admin/activities').send(bannerDraft).expect(201);
    await adminApi(app, token)
      .post('/api/v1/admin/activities')
      .send({ ...bannerDraft, name: '第一张 banner', bannerOrder: 1 })
      .expect(201);
    await adminApi(app, token)
      .post('/api/v1/admin/activities')
      .send({ ...bannerDraft, name: '不展示', published: false, bannerOrder: 0 })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get('/api/v1/activities/banners')
      .expect(200);
    expect(response.body.data.map((item: { name: string }) => item.name)).toEqual([
      '第一张 banner',
      '首页冬季活动',
    ]);
  });

  it('种子数据自带一条首页轮播（issue #81）', async () => {
    // beforeEach 里清空了仓库，这里重置回默认种子，验证默认数据就能撑起首页轮播
    app.get(ActivityStore).reset();
    const response = await request(app.getHttpServer())
      .get('/api/v1/activities/banners')
      .expect(200);
    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'activity-001',
          name: '秋日探索季',
          imageUrl: '/mock/activities/activity-001.webp',
          link: '/activities/activity-001',
        }),
      ]),
    );
  });

  it('拒绝非图片格式和超过 5MB 的上传', async () => {
    const textResponse = await adminApi(app, token)
      .post('/api/v1/admin/activities/banner-image')
      .attach('file', Buffer.from('not-an-image'), {
        filename: 'banner.txt',
        contentType: 'text/plain',
      })
      .expect(400);
    expect(textResponse.body.error.code).toBe('BANNER_IMAGE_TYPE_UNSUPPORTED');

    await adminApi(app, token)
      .post('/api/v1/admin/activities/banner-image')
      .attach('file', Buffer.alloc(5 * 1024 * 1024 + 1), {
        filename: 'banner.webp',
        contentType: 'image/webp',
      })
      .expect(413);
  });
});
