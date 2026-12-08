import type {
  AiFollowupRequest,
  AiFollowupResponse,
  AiRecommendRequest,
  AiRecommendResponse,
  ApiError,
  ApiResponse,
} from '@tuyue/contracts';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api';

/**
 * AI 推荐接口的错误。
 *
 * `code` 保留服务端的业务错误码（`VISITOR_LOGIN_REQUIRED` / `INVALID_AI_REQUEST`）：
 * 401 要提示「访客标识丢失」，400 是「需求写得太长」这类可以改输入解决的问题，
 * 两者的处理方式不同，只留一句 message 的话页面没法区分。
 */
export class AiRecommendApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status = 0,
  ) {
    super(message);
    this.name = 'AiRecommendApiError';
  }
}

/**
 * 提交自然语言选车需求（US-AI-01 / US-AI-02）。
 *
 * 访客标识走 `x-visitor-id` 请求头，与对比栏共用同一个 id（US-CMP-01 的约定），
 * 服务端未收到标识时直接 401，这里不额外兜底——没有标识就该让页面提示用户刷新。
 */
export async function fetchAiRecommend(
  request: AiRecommendRequest,
  visitorId: string,
): Promise<AiRecommendResponse> {
  const response = await fetch(`${apiBaseUrl}/v1/ai/recommend`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-visitor-id': visitorId,
    },
    body: JSON.stringify(request),
  });

  const body = (await response.json().catch(() => null)) as
    ApiResponse<AiRecommendResponse> | ApiError | null;

  if (!response.ok || !body || !body.success) {
    const error = body && !body.success ? body.error : null;
    throw new AiRecommendApiError(
      error?.code ?? 'NETWORK_ERROR',
      error?.message ?? `请求失败（HTTP ${response.status}）`,
      response.status,
    );
  }

  return body.data;
}

/**
 * 携带最近五轮上下文继续追问（US-AI-03）。错误结构与首次推荐保持一致，
 * 页面可以复用相同的 401、输入错误及网络异常提示。
 */
export async function fetchAiFollowup(
  request: AiFollowupRequest,
  visitorId: string,
): Promise<AiFollowupResponse> {
  const response = await fetch(`${apiBaseUrl}/v1/ai/followup`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-visitor-id': visitorId,
    },
    body: JSON.stringify(request),
  });

  const body = (await response.json().catch(() => null)) as
    ApiResponse<AiFollowupResponse> | ApiError | null;

  if (!response.ok || !body || !body.success) {
    const error = body && !body.success ? body.error : null;
    throw new AiRecommendApiError(
      error?.code ?? 'NETWORK_ERROR',
      error?.message ?? `请求失败（HTTP ${response.status}）`,
      response.status,
    );
  }

  return body.data;
}
