import { Platform } from 'react-native';
import {
  AdminStats,
  AuthResponse,
  Comic,
  ComicPayload,
  DbOverview,
  DbTableRowsResponse,
  Order,
} from '../types/comic';

/**
 * CẤU HÌNH ĐỊA CHỈ KẾT NỐI BACKEND (API BASE URL).
 */
function resolveApiOrigin(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.replace(/\/$/, '');
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const port = window.location.port;
    if (port === '8081' || port === '19006' || port === '19000') {
      return `http://${window.location.hostname}:8080`;
    }
    return '';
  }

  return Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';
}

export const API_ORIGIN = resolveApiOrigin();

export function resolveImageUrl(path?: string | null): string {
  if (!path) {
    return `${API_ORIGIN}/api/covers/default-comic.png`;
  }
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_ORIGIN}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const errorMessage = data?.message || `Lỗi kết nối máy chủ (${response.status})`;
    throw new Error(errorMessage);
  }
  return data as T;
}

// ==============================================================================
// API CỬA HÀNG & NGƯỜI DÙNG
// ==============================================================================

export function fetchComics(category?: string, keyword?: string): Promise<Comic[]> {
  const params = new URLSearchParams();
  if (category && category !== 'Tất cả') {
    params.append('category', category);
  }
  if (keyword && keyword.trim().length > 0) {
    params.append('q', keyword.trim());
  }
  const query = params.toString();
  return request<Comic[]>(`/api/comics${query ? `?${query}` : ''}`);
}

export function fetchCategories(): Promise<string[]> {
  return request<string[]>('/api/comics/categories');
}

export function fetchCoverPresets(): Promise<string[]> {
  return request<string[]>('/api/comics/cover-presets');
}

export function loginApi(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function registerApi(fullName: string, email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ fullName, email, password }),
  });
}

export function createOrderApi(
  payload: {
    customerName: string;
    phone: string;
    shippingAddress: string;
    paymentMethod: string;
    note?: string;
    items: { comicId: number; quantity: number }[];
  },
  token?: string | null
): Promise<Order> {
  return request<Order>(
    '/api/orders',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export function fetchMyOrdersApi(token: string): Promise<Order[]> {
  return request<Order[]>('/api/orders/my', {}, token);
}

// ==============================================================================
// API QUẢN TRỊ VIÊN (ADMIN DASHBOARD & DB PREVIEW)
// ==============================================================================

export function createComicApi(payload: ComicPayload, token: string): Promise<Comic> {
  return request<Comic>(
    '/api/comics',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

export function updateComicApi(id: number, payload: ComicPayload, token: string): Promise<Comic> {
  return request<Comic>(
    `/api/comics/${id}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );
}

export function deleteComicApi(id: number, token: string): Promise<void> {
  return request<void>(`/api/comics/${id}`, { method: 'DELETE' }, token);
}

export async function uploadCoverFileApi(file: File, token: string): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_ORIGIN}/api/comics/upload-cover`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || 'Upload ảnh bìa thất bại');
  }
  return data.coverUrl as string;
}

export function updateOrderStatusApi(id: number, status: string, token: string): Promise<Order> {
  return request<Order>(
    `/api/orders/${id}/status`,
    { method: 'PATCH', body: JSON.stringify({ status }) },
    token
  );
}

export function fetchAdminStatsApi(token: string): Promise<AdminStats> {
  return request<AdminStats>('/api/admin/stats', {}, token);
}

export function fetchDbOverviewApi(token: string): Promise<DbOverview> {
  return request<DbOverview>('/api/admin/db/overview', {}, token);
}

export function fetchDbTableRowsApi(tableName: string, token: string): Promise<DbTableRowsResponse> {
  return request<DbTableRowsResponse>(`/api/admin/db/tables/${tableName}`, {}, token);
}
