import type {
  AiFollowupRequest,
  AiFollowupResponse,
  AiRecommendRequest,
  AiRecommendResponse,
  ApiError,
  ApiResponse,
} from '@tuyue/contracts';
import { getVisitorId } from '../compare/compare.storage';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api';

async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-visitor-id': getVisitorId(),
    },
    body: JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | ApiError | null;
  if (!response.ok || !payload || payload.success !== true) {
    const message =
      payload && payload.success === false ? payload.error.message : 'AI 服务暂时不可用';
    throw new Error(message);
  }
  return payload.data;
}

export function requestRecommendation(input: AiRecommendRequest): Promise<AiRecommendResponse> {
  return post('/v1/ai/recommend', input);
}

export function requestFollowup(input: AiFollowupRequest): Promise<AiFollowupResponse> {
  return post('/v1/ai/followup', input);
}
