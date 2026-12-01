import type { ApiResponse, DashboardMetrics, DashboardRange } from '@tuyue/contracts';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api';

export async function fetchDashboard(range: DashboardRange): Promise<DashboardMetrics> {
  const response = await fetch(`${apiBaseUrl}/v1/analytics/dashboard?range=${range}`);
  if (!response.ok) throw new Error(`API request failed: ${response.status}`);
  const body = (await response.json()) as ApiResponse<DashboardMetrics>;
  return body.data;
}
