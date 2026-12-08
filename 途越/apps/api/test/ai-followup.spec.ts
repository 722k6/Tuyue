import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildFollowupQuery, parseAiFollowupRequest } from '../src/ai/ai-followup.js';
import { createApplication } from '../src/app.js';
import { carRepository } from '../src/car-repository.js';

const VISITOR = { 'x-visitor-id': 'visitor-followup-001' };

describe('US-AI-03 推荐结果追问', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApplication();
    await app.init();
  });

  beforeEach(() => carRepository.reset());
  afterAll(async () => app.close());

  it('只携带最近 5 轮上下文', () => {
    const history = Array.from({ length: 14 }, (_, index) => ({
      role: index % 2 === 0 ? ('user' as const) : ('assistant' as const),
      content: `消息 ${index + 1}`,
    }));

    const parsed = parseAiFollowupRequest({
      message: '续航怎么样？',
      conversationId: 'conversation-1',
      history,
    });

    expect(parsed.history).toHaveLength(10);
    expect(parsed.history[0]?.content).toBe('消息 5');
    expect(parsed.history[9]?.content).toBe('消息 14');
    expect(buildFollowupQuery(parsed)).toContain('消息 14');
    expect(buildFollowupQuery(parsed)).not.toContain('消息 4');
  });

  it('空追问返回 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ai/followup')
      .set(VISITOR)
      .send({ message: '  ', history: [] })
      .expect(400);

    expect(response.body.error.code).toBe('INVALID_AI_FOLLOWUP');
  });

  it('未提供访客标识返回 401', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/ai/followup')
      .send({ message: '续航怎么样？', history: [] })
      .expect(401);
  });

  it('返回可恢复的会话编号和真实车型推荐', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ai/followup')
      .set(VISITOR)
      .send({
        message: '更看重续航，继续推荐',
        conversationId: 'conversation-1',
        history: [
          { role: 'user', content: '想买一台家用 SUV' },
          { role: 'assistant', content: '已为你找到候选车型。' },
        ],
      })
      .expect(200);

    expect(response.body.data.conversationId).toBe('conversation-1');
    expect(response.body.data.message).toEqual(expect.any(String));
    expect(response.body.data.items.length).toBeGreaterThan(0);
    const catalogIds = new Set(carRepository.listPublishedDetails().map((car) => car.id));
    expect(
      response.body.data.items.every((item: { car: { id: string } }) =>
        catalogIds.has(item.car.id),
      ),
    ).toBe(true);
  });
});
