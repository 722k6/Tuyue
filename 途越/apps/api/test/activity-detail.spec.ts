import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ActivityStore } from '../src/activities/activity-store.js';
import { createApplication } from '../src/app.js';

/**
 * 前台活动接口（US-ACT-01）。
 *
 * 种子数据（packages/test-utils 的 mockActivities）按当天时间偏移生成，
 * 因此这四条固定 id 的形态在任何一天跑都成立：
 * activity-001 进行中 / activity-002 即将开始 / activity-003 已结束 / activity-004 未发布。
 */
const ONGOING_ID = 'activity-001';
const UPCOMING_ID = 'activity-002';
const ENDED_ID = 'activity-003';
const DRAFT_ID = 'activity-004';

describe('public activities API（US-ACT-01）', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
  });

  beforeEach(() => {
    app.get(ActivityStore).reset();
  });

  afterAll(async () => app.close());

  it('列表只包含已发布且未到期的活动', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/activities').expect(200);

    const ids = (response.body.data as Array<{ id: string }>).map((item) => item.id);
    expect(ids).toContain(ONGOING_ID);
    expect(ids).toContain(UPCOMING_ID);
    expect(ids).not.toContain(ENDED_ID);
    expect(ids).not.toContain(DRAFT_ID);
  });

  it('详情返回进行中活动的完整字段', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/activities/${ONGOING_ID}`)
      .expect(200);

    expect(response.body.data).toMatchObject({
      id: ONGOING_ID,
      name: '秋日探索季',
      published: true,
    });
    expect(response.body.data.startsAt).toEqual(expect.any(String));
    expect(response.body.data.endsAt).toEqual(expect.any(String));
    expect(response.body.data.summary).not.toBe('');
  });

  it('已结束的活动仍可访问详情（访客从旧链接进来不该只看到 404）', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/activities/${ENDED_ID}`)
      .expect(200);

    expect(response.body.data.id).toBe(ENDED_ID);
    expect(new Date(response.body.data.endsAt).getTime()).toBeLessThan(Date.now());
  });

  it('未发布的草稿按 404 处理，避免内容提前泄露', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/activities/${DRAFT_ID}`)
      .expect(404);

    expect(response.body.error.code).toBe('ACTIVITY_NOT_FOUND');
  });

  it('不存在的 id 返回 404', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/activities/activity-not-exist')
      .expect(404);

    expect(response.body.error.code).toBe('ACTIVITY_NOT_FOUND');
  });
});
