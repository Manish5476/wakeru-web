export class APIError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: any,
  ) {
    super(message);
    this.name = 'APIError';
  }
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  timestamp?: string;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    pages: number;
    totalPages?: number;
    hasMore?: boolean;
  };
}

export interface PaginatedResponse<T> {
  items?: T[];
  expenses?: T[];
  trips?: T[];
  transactions?: T[];
  notifications?: T[];
  friends?: T[];
  pagination: {
    total?: number;
    totalCount?: number;
    totalPages?: number;
    page: number;
    limit: number;
    pages?: number;
    hasMore?: boolean;
  };
}

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined | null>;
  idempotencyKey?: string;
  regionCode?: string;
  body?: any;
}

export type RegionCode = 'IN' | 'US' | 'EU' | 'SEA';

let activeRegionCode: RegionCode = 'IN';

export function getRegionCode(): RegionCode {
  if (typeof document !== 'undefined') {
    const match = document.cookie.match(/(?:^|;\s*)wakeru_region_code=([^;]+)/);
    if (match?.[1]) {
      const code = decodeURIComponent(match[1]).toUpperCase();
      if (code === 'IN' || code === 'US' || code === 'EU' || code === 'SEA') {
        activeRegionCode = code;
        return code;
      }
    }
  }
  return activeRegionCode;
}

const DEFAULT_API_BASE_URL = 'https://wakeru.onrender.com/api/v1';

const ACCESS_TOKEN_KEY = 'token';
const LEGACY_ACCESS_TOKEN_KEY = 'tripsplit_access_token';
const REFRESH_TOKEN_KEY = 'refreshToken';
const VENDOR_TOKEN_KEY = 'wakeru_vendor_token';

function readStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (value) {
      window.localStorage.setItem(key, value);
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getStoredAccessToken(): string | null {
  return readStorage(ACCESS_TOKEN_KEY) || readStorage(LEGACY_ACCESS_TOKEN_KEY);
}

export function setStoredAccessToken(token: string | null): void {
  writeStorage(ACCESS_TOKEN_KEY, token);
  if (!token) {
    writeStorage(LEGACY_ACCESS_TOKEN_KEY, null);
  }
}

export function getStoredRefreshToken(): string | null {
  return readStorage(REFRESH_TOKEN_KEY);
}

export function setStoredRefreshToken(token: string | null): void {
  writeStorage(REFRESH_TOKEN_KEY, token);
}

export function getStoredVendorToken(): string | null {
  return readStorage(VENDOR_TOKEN_KEY);
}

export function setStoredVendorToken(token: string | null): void {
  writeStorage(VENDOR_TOKEN_KEY, token);
}

export function clearStoredAuthTokens(): void {
  setStoredAccessToken(null);
  setStoredRefreshToken(null);
  setStoredVendorToken(null);
}

export function isVendorScopedEndpoint(endpoint: string): boolean {
  const normalized = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return normalized.startsWith('/vendor/') || normalized === '/vendor';
}

export function isPublicVendorAuthEndpoint(endpoint: string): boolean {
  const normalized = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return (
    normalized === '/vendor/login' ||
    normalized === '/vendor/register' ||
    normalized === '/vendor/session' ||
    normalized === '/vendor/onboard'
  );
}

export async function setRegionCode(regionCode: RegionCode): Promise<void> {
  activeRegionCode = regionCode;
  if (typeof document !== 'undefined') {
    document.cookie = `wakeru_region_code=${encodeURIComponent(regionCode)}; Path=/; SameSite=Lax; Max-Age=${30 * 24 * 60 * 60}`;
  }
  if (typeof window !== 'undefined' && getApiBaseUrl().startsWith('/')) {
    await fetch('/api/v1/region', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ regionCode }),
    }).catch(() => null);
  }
}

export const getApiBaseUrl = (): string => {
  const configured =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    (typeof window === 'undefined' ? process.env.WAKERU_API_BASE_URL : undefined);
  if (configured) {
    const trimmed = configured.trim().replace(/\/+$/, '');
    if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
      return trimmed;
    }
  }
  return DEFAULT_API_BASE_URL;
};

function isSameOriginUrl(fullPath: string): boolean {
  if (!fullPath.startsWith('http')) return true;
  if (typeof window === 'undefined') return false;
  try {
    return new URL(fullPath).origin === window.location.origin;
  } catch {
    return false;
  }
}

export async function exchangeVendorTokenForClient(
  accessToken: string,
): Promise<{ token: string; vendor: any } | null> {
  const baseUrl = getApiBaseUrl();
  const res = await fetch(`${baseUrl}/vendor/session`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({}),
  }).catch(() => null);

  if (!res || !res.ok) return null;
  const json = (await res.json().catch(() => null)) as any;
  const payload = json?.data || json;
  if (payload?.token) {
    const token = String(payload.token);
    setStoredVendorToken(token);
    return { token, vendor: payload.vendor || null };
  }
  return null;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function fetchClient<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { params, idempotencyKey, regionCode, ...customConfig } = options;

  const baseUrl = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const fullPath = `${baseUrl}${cleanEndpoint}`;
  const sameOrigin = isSameOriginUrl(fullPath);
  const url = fullPath.startsWith('http')
    ? new URL(fullPath)
    : new URL(fullPath, typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.append(key, String(value));
      }
    });
  }

  const headers = new Headers(customConfig.headers);
  const isFormData =
    typeof FormData !== 'undefined' && customConfig.body instanceof FormData;

  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('Accept', 'application/json');

  // Render's CORS Allow-Headers excludes X-Region-Code; send it only on same-origin BFF calls
  if (sameOrigin && !headers.has('X-Region-Code')) {
    headers.set('X-Region-Code', regionCode || getRegionCode());
  }

  const method = (customConfig.method || 'GET').toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    headers.set('Idempotency-Key', idempotencyKey || generateIdempotencyKey());
  }

  const vendorScoped =
    isVendorScopedEndpoint(cleanEndpoint) && !isPublicVendorAuthEndpoint(cleanEndpoint);
  const accessToken = typeof window !== 'undefined' ? getStoredAccessToken() : null;

  if (!headers.has('Authorization') && typeof window !== 'undefined') {
    let token = vendorScoped ? getStoredVendorToken() : accessToken;
    if (vendorScoped && !token && accessToken) {
      const exchanged = await exchangeVendorTokenForClient(accessToken);
      token = exchanged?.token || null;
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  let body = customConfig.body;
  if (body && typeof body === 'object' && !isFormData && !(body instanceof Blob)) {
    body = JSON.stringify(body);
  }

  const requestTarget = fullPath.startsWith('http')
    ? url.toString()
    : `${url.pathname}${url.search}`;
  const credentialsMode: RequestCredentials = sameOrigin ? 'include' : 'same-origin';

  let response = await fetch(requestTarget, {
    ...customConfig,
    credentials: credentialsMode,
    headers,
    body,
  });

  if (response.status === 401 && vendorScoped && accessToken) {
    const refreshed = await exchangeVendorTokenForClient(accessToken);
    if (refreshed?.token) {
      headers.set('Authorization', `Bearer ${refreshed.token}`);
      response = await fetch(requestTarget, {
        ...customConfig,
        credentials: credentialsMode,
        headers,
        body,
      });
    }
  }

  if (!response.ok) {
    let errorData: any;
    try {
      errorData = await response.json();
    } catch {
      errorData = { message: response.statusText || 'An error occurred.' };
    }

    const code = errorData?.code || errorData?.error?.code || 'API_ERROR';
    const message =
      errorData?.message ||
      errorData?.error?.message ||
      (response.status === 401
        ? 'Session expired or unauthorized.'
        : 'An error occurred during request.');

    throw new APIError(
      response.status,
      code,
      message,
      errorData?.details || errorData?.error?.details,
    );
  }

  if (response.status === 204) {
    return {} as T;
  }

  const json = await response.json();
  if (json && typeof json === 'object' && 'success' in json && !json.success) {
    throw new APIError(
      response.status,
      json.error?.code || json.code || 'API_ERROR',
      json.error?.message || json.message || 'Request failed.',
      json.error?.details,
    );
  }

  return json as T;
}

export const apiClient = {
  get: <T = any>(endpoint: string, options?: RequestOptions): Promise<T> =>
    fetchClient<T>(endpoint, { ...options, method: 'GET' }),

  post: <T = any>(endpoint: string, body?: any, options?: RequestOptions): Promise<T> =>
    fetchClient<T>(endpoint, { ...options, method: 'POST', body }),

  put: <T = any>(endpoint: string, body?: any, options?: RequestOptions): Promise<T> =>
    fetchClient<T>(endpoint, { ...options, method: 'PUT', body }),

  patch: <T = any>(endpoint: string, body?: any, options?: RequestOptions): Promise<T> =>
    fetchClient<T>(endpoint, { ...options, method: 'PATCH', body }),

  delete: <T = any>(endpoint: string, options?: RequestOptions): Promise<T> =>
    fetchClient<T>(endpoint, { ...options, method: 'DELETE' }),

  upload: <T = any>(
    endpoint: string,
    formData: FormData,
    options?: RequestOptions,
  ): Promise<T> =>
    fetchClient<T>(endpoint, { ...options, method: 'POST', body: formData }),
};

export default apiClient;
