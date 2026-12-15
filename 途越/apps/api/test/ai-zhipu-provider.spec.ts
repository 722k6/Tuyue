import { afterEach, describe, expect, it, vi } from 'vitest';
import { carRepository } from '../src/car-repository.js';
import { OpenAiCompatibleProvider } from '../src/ai/recommend-provider.js';

const CARS = carRepository.listPublishedDetails();
const REQUEST = { query: '家用 SUV' };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function provider() {
  return new OpenAiCompatibleProvider('test-key', 'glm-4-flash', 'https://open.bigmodel.cn/api/paas/v4', 1000);
}

describe('智谱 OpenAI 兼容 provider', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('调用 chat/completions 并解析 carIds 与 message', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        choices: [{ message: { content: '{"carIds":["ty-ev-001"],"message":"推荐"}' } }],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await provider().recommend({ request: REQUEST, cars: CARS });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://open.bigmodel.cn/api/paas/v4/chat/completions');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer test-key');
    expect(result.message).toBe('推荐');
    expect(result.items[0]?.car.id).toBe('ty-ev-001');
    expect(result.items[0]?.reasons.length).toBeGreaterThan(0);
  });

  it('非 2xx 响应抛错', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: 'x' }, 429)));
    await expect(provider().recommend({ request: REQUEST, cars: CARS })).rejects.toThrow('429');
  });

  it('返回内容不是 JSON 时抛错', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ choices: [{ message: { content: '不是 JSON' } }] })),
    );
    await expect(provider().recommend({ request: REQUEST, cars: CARS })).rejects.toThrow();
  });

  it('只返回库外车型 id 时抛错', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({ choices: [{ message: { content: '{"carIds":["not-exist"]}' } }] }),
      ),
    );
    await expect(provider().recommend({ request: REQUEST, cars: CARS })).rejects.toThrow();
  });

  it('未配置 Key 时抛错', async () => {
    const noKey = new OpenAiCompatibleProvider('', 'glm-4-flash', 'https://x', 1000);
    await expect(noKey.recommend({ request: REQUEST, cars: CARS })).rejects.toThrow('未配置');
  });
});
