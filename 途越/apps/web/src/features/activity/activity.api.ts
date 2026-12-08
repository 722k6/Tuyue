import type { ActivityDto, ApiResponse, HomeBanner } from '@tuyue/contracts';
import { ApiRequestError } from '../../api';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api';

/** 活动列表。includeEnded=true 时连同「已结束」的已发布活动一起返回（US-ACT-01 分组用）。 */
export async function fetchActivities(includeEnded = false): Promise<ActivityDto[]> {
  const path = includeEnded ? '/v1/activities?includeEnded=true' : '/v1/activities';
  const response = await fetch(`${apiBaseUrl}${path}`);
  if (!response.ok) {
    throw new ApiRequestError(response.status, `API request failed: ${response.status}`);
  }
  const body = (await response.json()) as ApiResponse<ActivityDto[]>;
  return body.data;
}

export async function fetchActivity(id: string): Promise<ActivityDto> {
  const response = await fetch(`${apiBaseUrl}/v1/activities/${encodeURIComponent(id)}`);
  if (!response.ok) {
    throw new ApiRequestError(response.status, `API request failed: ${response.status}`);
  }
  const body = (await response.json()) as ApiResponse<ActivityDto>;
  return body.data;
}

export async function fetchHomeBanners(): Promise<HomeBanner[]> {
  const response = await fetch(`${apiBaseUrl}/v1/activities/banners`);
  if (!response.ok) throw new Error(`API request failed: ${response.status}`);
  const body = (await response.json()) as ApiResponse<HomeBanner[]>;
  return body.data;
}
