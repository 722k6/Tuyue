import type { ActivityDto, ApiResponse, HomeBanner } from '@tuyue/contracts';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api';

export async function fetchActivities(): Promise<ActivityDto[]> {
  const response = await fetch(`${apiBaseUrl}/v1/activities`);
  if (!response.ok) throw new Error(`API request failed: ${response.status}`);
  const body = (await response.json()) as ApiResponse<ActivityDto[]>;
  return body.data;
}

export async function fetchHomeBanners(): Promise<HomeBanner[]> {
  const response = await fetch(`${apiBaseUrl}/v1/activities/banners`);
  if (!response.ok) throw new Error(`API request failed: ${response.status}`);
  const body = (await response.json()) as ApiResponse<HomeBanner[]>;
  return body.data;
}
