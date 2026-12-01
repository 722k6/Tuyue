import type {
  ApiResponse,
  DealerDto,
  DealerFilterOptions,
  DealerQuery,
} from '@tuyue/contracts';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api';

/** 只把真正生效的条件写进 query string：空条件不带 `?city=`，便于缓存和日志排查。 */
function toQueryString(query: DealerQuery): string {
  const params = new URLSearchParams();
  if (query.city) params.set('city', query.city);
  if (query.brand) params.set('brand', query.brand);
  const search = params.toString();
  return search ? `?${search}` : '';
}

export async function fetchDealers(query: DealerQuery = {}): Promise<DealerDto[]> {
  const response = await fetch(`${apiBaseUrl}/v1/dealers${toQueryString(query)}`);
  if (!response.ok) throw new Error(`API request failed: ${response.status}`);
  const body = (await response.json()) as ApiResponse<DealerDto[]>;
  return body.data;
}

export async function fetchDealerFilterOptions(): Promise<DealerFilterOptions> {
  const response = await fetch(`${apiBaseUrl}/v1/dealers/filters`);
  if (!response.ok) throw new Error(`API request failed: ${response.status}`);
  const body = (await response.json()) as ApiResponse<DealerFilterOptions>;
  return body.data;
}
