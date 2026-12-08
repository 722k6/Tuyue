import type { ActivityDto, ApiResponse, HomeBanner } from '@tuyue/contracts';
import { webApi } from '../../api';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api';

/**
 * 活动接口。
 *
 * 统一走 webApi：详情页必须按 404 区分「活动不存在」和「接口挂了」，
 * 只有带 status 的 ApiRequestError 能提供这个信息，自己拼 fetch 会把它丢掉。
 */
export async function fetchActivities(): Promise<ActivityDto[]> {
  const response = await webApi.activities();
  return response.data;
}

export async function fetchActivity(id: string): Promise<ActivityDto> {
  const response = await webApi.activity(id);
  return response.data;
}

export async function fetchHomeBanners(): Promise<HomeBanner[]> {
  const response = await fetch(`${apiBaseUrl}/v1/activities/banners`);
  if (!response.ok) throw new Error(`API request failed: ${response.status}`);
  const body = (await response.json()) as ApiResponse<HomeBanner[]>;
  return body.data;
}
