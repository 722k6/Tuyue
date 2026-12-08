import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApplication } from '../src/app.js';
import { adminApi, loginToken } from './support/auth.js';

describe('admin users API（US-ADM-01）', () => {
  let app: INestApplication;
  let superToken: string;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
    superToken = await loginToken(app, 'superAdmin');
  });

  afterAll(async () => app.close());

  it('超级管理员创建账号并分配角色，且不返回密码哈希', async () => {
    const response = await adminApi(app, superToken)
      .post('/api/v1/admin/users')
      .send({ username: 'ops_editor', password: 'Passw0rd1', role: 'editor', displayName: '运营编辑' })
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data).toMatchObject({
      username: 'ops_editor',
      role: 'editor',
      displayName: '运营编辑',
    });
    expect(response.body.data).not.toHaveProperty('passwordHash');
    expect(response.body.data.permissions).toContain('content:edit');

    // 新账号能立即用同一密码登录
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'ops_editor', password: 'Passw0rd1' })
      .expect(200);
    expect(login.body.data.user.role).toBe('editor');
  });

  it('用户名重复返回 409', async () => {
    const response = await adminApi(app, superToken)
      .post('/api/v1/admin/users')
      .send({ username: 'admin', password: 'Passw0rd1', role: 'reviewer' })
      .expect(409);
    expect(response.body.success).toBe(false);
  });

  it('弱密码返回 400', async () => {
    const response = await adminApi(app, superToken)
      .post('/api/v1/admin/users')
      .send({ username: 'weak_user', password: '123', role: 'editor' })
      .expect(400);
    expect(response.body.error.code).toBe('ADMIN_PASSWORD_WEAK');
  });

  it('角色非法返回 400', async () => {
    const response = await adminApi(app, superToken)
      .post('/api/v1/admin/users')
      .send({ username: 'bad_role', password: 'Passw0rd1', role: 'owner' })
      .expect(400);
    expect(response.body.error.code).toBe('ADMIN_ROLE_INVALID');
  });

  it('普通管理员越权创建返回 403', async () => {
    const editorToken = await loginToken(app, 'editor');
    await adminApi(app, editorToken)
      .post('/api/v1/admin/users')
      .send({ username: 'blocked_user', password: 'Passw0rd1', role: 'editor' })
      .expect(403);
  });

  it('未登录返回 401', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/users')
      .send({ username: 'anon', password: 'Passw0rd1', role: 'editor' })
      .expect(401);
  });
});
