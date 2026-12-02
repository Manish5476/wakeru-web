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

export async function setRegionCode(regionCode: RegionCode): Promise<void> {
  activeRegionCode = regionCode;
  if (typeof window !== 'undefined') {
    await fetch('/api/v1/region', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ regionCode }),
    }).catch(() => null);
  }
}

export const getApiBaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    return '/api/v1';
  }
  const configured =
    process.env.WAKERU_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
  if (configured && /^https?:\/\//i.test(configured.trim())) {
    return configured.trim().replace(/\/+$/, '');
  }
  return 'https://wakeru.onrender.com/api/v1';
};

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

  if (!headers.has('X-Region-Code')) {
    headers.set('X-Region-Code', regionCode || getRegionCode());
  }

  const method = (customConfig.method || 'GET').toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    headers.set('Idempotency-Key', idempotencyKey || generateIdempotencyKey());
  }

  let body = customConfig.body;
  if (body && typeof body === 'object' && !isFormData && !(body instanceof Blob)) {
    body = JSON.stringify(body);
  }

  const response = await fetch(
    fullPath.startsWith('http') ? url.toString() : `${url.pathname}${url.search}`,
    {
      ...customConfig,
      credentials: 'include',
      headers,
      body,
    },
  );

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
