import type {
  ActivityAdminView,
  ActivityDraftInput,
  AdminCarSearchItem,
  ApiError,
  ApiResponse,
  AppConfigInput,
  AppConfigItem,
  AuthResponse,
  AuthUser,
  BannerImageUploadResponse,
  CarDetail,
  CarDraftInput,
  CarImage,
  CarImageInput,
  CarParameter,
  CarRankingUpdateRequest,
  CreateAdminUserRequest,
  DealerDto,
  DealerInput,
  LoginRequest,
  PaginatedResponse,
} from '@tuyue/contracts';
import { getAdminRole, getAdminUserHeader } from './features/admin-session';
import { getAccessToken, notifyUnauthorized } from './session';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api';

export class ApiRequestError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly details: unknown = null,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

/** 临时角色头：US-SYS-01 接入 Token 后删除。 */
function sessionHeaders(): Record<string, string> {
  const role = getAdminRole();
  if (!role) return {};
  return { 'x-admin-role': role, 'x-admin-user': getAdminUserHeader() };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  // 登录接口自身返回 401 表示密码错误，不能当成登录态失效
  const token = path === '/v1/auth/login' ? null : getAccessToken();
  if (token) headers.set('authorization', `Bearer ${token}`);
  for (const [name, value] of Object.entries(sessionHeaders())) headers.set(name, value);

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...init, headers });
  } catch {
    throw new ApiRequestError('NETWORK_ERROR', '无法连接接口服务，请确认 API 已启动', 0);
  }
  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | ApiError | null;
  if (response.status === 401 && token) notifyUnauthorized();
  if (!response.ok || !payload || payload.success !== true) {
    const error = payload && payload.success === false ? payload.error : null;
    throw new ApiRequestError(
      error?.code ?? 'REQUEST_FAILED',
      error?.message ?? `请求失败（${response.status}）`,
      response.status,
      error?.details ?? null,
    );
  }
  return payload.data;
}

export function resolveAssetUrl(path: string): string {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  return `${apiBaseUrl.replace(/\/api\/?$/, '')}${path}`;
}

export interface CarListParams {
  keyword?: string;
  status?: string;
  page?: number;
  pageSize?: number;
  sortBy?: 'updatedAt' | 'weight';
  sortDirection?: 'asc' | 'desc';
}

function toQuery(params: CarListParams): string {
  const search = new URLSearchParams();
  if (params.keyword) search.set('keyword', params.keyword);
  if (params.status) search.set('status', params.status);
  if (params.sortBy) search.set('sortBy', params.sortBy);
  if (params.sortDirection) search.set('sortDirection', params.sortDirection);
  search.set('page', String(params.page ?? 1));
  search.set('pageSize', String(params.pageSize ?? 10));
  return search.toString();
}

export const carsApi = {
  list(params: CarListParams = {}): Promise<PaginatedResponse<AdminCarSearchItem>> {
    return request(`/v1/admin/cars/search?${toQuery(params)}`);
  },
  updateRanking(id: string, input: CarRankingUpdateRequest): Promise<CarDetail> {
    return request(`/v1/admin/cars/${encodeURIComponent(id)}/ranking`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
  },
  detail(id: string): Promise<CarDetail> {
    return request(`/v1/admin/cars/${encodeURIComponent(id)}`);
  },
  create(input: CarDraftInput): Promise<CarDetail> {
    return request('/v1/admin/cars', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
  },
  update(id: string, input: CarDraftInput): Promise<CarDetail> {
    return request(`/v1/admin/cars/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
  },
  remove(id: string): Promise<{ id: string }> {
    return request(`/v1/admin/cars/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  saveParameters(id: string, parameters: CarParameter[]): Promise<CarDetail> {
    return request(`/v1/admin/cars/${encodeURIComponent(id)}/parameters`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ parameters }),
    });
  },
  uploadImages(id: string, files: File[]): Promise<CarImage[]> {
    const body = new FormData();
    for (const file of files) body.append('files', file);
    return request(`/v1/admin/cars/${encodeURIComponent(id)}/images`, { method: 'POST', body });
  },
  saveImages(id: string, images: CarImageInput[]): Promise<CarImage[]> {
    return request(`/v1/admin/cars/${encodeURIComponent(id)}/images`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ images }),
    });
  },
  removeImage(id: string, imageId: string): Promise<CarImage[]> {
    return request(
      `/v1/admin/cars/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}`,
      { method: 'DELETE' },
    );
  },
};

export const adminUsersApi = {
  list(): Promise<AuthUser[]> {
    return request('/v1/admin/users');
  },
  create(input: CreateAdminUserRequest): Promise<AuthUser> {
    return request('/v1/admin/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
  },
};

export const activitiesApi = {
  list(): Promise<ActivityAdminView[]> {
    return request('/v1/admin/activities');
  },
  create(input: ActivityDraftInput): Promise<ActivityAdminView> {
    return request('/v1/admin/activities', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
  },
  update(id: string, input: ActivityDraftInput): Promise<ActivityAdminView> {
    return request(`/v1/admin/activities/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
  },
  remove(id: string): Promise<{ id: string }> {
    return request(`/v1/admin/activities/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  uploadBanner(file: File): Promise<BannerImageUploadResponse> {
    const body = new FormData();
    body.append('file', file);
    return request('/v1/admin/activities/banner-image', { method: 'POST', body });
  },
};

export function login(input: LoginRequest): Promise<AuthResponse> {
  return request('/v1/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });
}

export const configsApi = {
  list(type?: string): Promise<AppConfigItem[]> {
    const query = type ? `?type=${encodeURIComponent(type)}` : '';
    return request(`/v1/admin/configs${query}`);
  },
  detail(id: string): Promise<AppConfigItem> {
    return request(`/v1/admin/configs/${encodeURIComponent(id)}`);
  },
  create(input: AppConfigInput): Promise<AppConfigItem> {
    return request('/v1/admin/configs', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
  },
  update(id: string, input: AppConfigInput): Promise<AppConfigItem> {
    return request(`/v1/admin/configs/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
  },
  remove(id: string): Promise<{ id: string }> {
    return request(`/v1/admin/configs/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

export interface DealerListParams {
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface DealerPageResult {
  total: number;
  page: number;
  pageSize: number;
  items: DealerDto[];
}

export const dealersApi = {
  list(params: DealerListParams = {}): Promise<DealerPageResult> {
    const search = new URLSearchParams();
    if (params.keyword) search.set('keyword', params.keyword);
    search.set('page', String(params.page ?? 1));
    search.set('pageSize', String(params.pageSize ?? 10));
    return request(`/v1/admin/dealers?${search.toString()}`);
  },
  detail(id: string): Promise<DealerDto> {
    return request(`/v1/admin/dealers/${encodeURIComponent(id)}`);
  },
  create(input: DealerInput): Promise<DealerDto> {
    return request('/v1/admin/dealers', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
  },
  update(id: string, input: DealerInput): Promise<DealerDto> {
    return request(`/v1/admin/dealers/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
  },
  remove(id: string): Promise<{ id: string }> {
    return request(`/v1/admin/dealers/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

export async function getHealth(): Promise<ApiResponse<{ status: 'ok' }>> {
  const response = await fetch(`${apiBaseUrl}/health`);
  if (!response.ok) throw new Error(`API request failed: ${response.status}`);
  return response.json() as Promise<ApiResponse<{ status: 'ok' }>>;
}
