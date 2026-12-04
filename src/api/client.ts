export class APIError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = 'APIError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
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

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  params?: Record<string, string | number | boolean | undefined | null>;
  idempotencyKey?: string;
  regionCode?: RegionCode;
  body?: BodyInit | object | null;
}

export type RegionCode = 'IN' | 'US' | 'EU' | 'SEA';

let activeRegionCode: RegionCode = 'IN';

function isRegionCode(value: string): value is RegionCode {
  return value === 'IN' || value === 'US' || value === 'EU' || value === 'SEA';
}

export function getRegionCode(): RegionCode {
  if (typeof document !== 'undefined') {
    const match = document.cookie.match(/(?:^|;\s*)wakeru_region_code=([^;]+)/);
    if (match?.[1]) {
      const code = decodeURIComponent(match[1]).toUpperCase();
      if (isRegionCode(code)) {
        activeRegionCode = code;
      }
    }
  }
  return activeRegionCode;
}

export function getApiBaseUrl(): string {
  return '/api/v1';
}

export async function setRegionCode(regionCode: RegionCode): Promise<void> {
  activeRegionCode = regionCode;
  if (typeof document !== 'undefined') {
    document.cookie = `wakeru_region_code=${encodeURIComponent(regionCode)}; Path=/; SameSite=Lax; Max-Age=${30 * 24 * 60 * 60}`;
  }
}

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  throw new Error('A secure random UUID implementation is required for API mutations.');
}

function buildRequestUrl(
  endpoint: string,
  params?: RequestOptions['params'],
): string {
  if (/^https?:\/\//i.test(endpoint) || endpoint.startsWith('//')) {
    throw new Error('API requests must use the same-origin BFF path.');
  }

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = new URL(`${getApiBaseUrl()}${cleanEndpoint}`, window.location.origin);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return `${url.pathname}${url.search}`;
}

async function readResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

function throwApiError(response: Response, body: unknown): never {
  const payload = body && typeof body === 'object'
    ? body as Record<string, unknown>
    : {};
  const error = payload.error && typeof payload.error === 'object'
    ? payload.error as Record<string, unknown>
    : {};
  const message = String(
    error.message ||
    payload.message ||
    (response.status === 401
      ? 'Session expired or unauthorized.'
      : response.statusText || 'An error occurred during the request.'),
  );
  const code = String(error.code || payload.code || 'API_ERROR');
  throw new APIError(response.status, code, message, error.details || payload.details);
}

export async function fetchClient<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    params,
    idempotencyKey,
    regionCode,
    body,
    headers: suppliedHeaders,
    ...requestOptions
  } = options;
  const method = (requestOptions.method || 'GET').toUpperCase();
  const headers = new Headers(suppliedHeaders);
  headers.set('Accept', 'application/json');
  headers.set('X-Region-Code', regionCode || getRegionCode());

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && body !== null && !isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !headers.has('Idempotency-Key')) {
    headers.set('Idempotency-Key', idempotencyKey || createIdempotencyKey());
  }

  let serializedBody: BodyInit | undefined;
  if (body !== undefined && body !== null && !['GET', 'HEAD'].includes(method)) {
    if (
      typeof body === 'string' ||
      isFormData ||
      (typeof Blob !== 'undefined' && body instanceof Blob) ||
      body instanceof ArrayBuffer ||
      body instanceof URLSearchParams
    ) {
      serializedBody = body as BodyInit;
    } else {
      serializedBody = JSON.stringify(body);
    }
  }

  const response = await fetch(buildRequestUrl(endpoint, params), {
    ...requestOptions,
    method,
    body: serializedBody,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });
  const responseBody = await readResponseBody(response);

  if (!response.ok) {
    throwApiError(response, responseBody);
  }

  if (
    responseBody &&
    typeof responseBody === 'object' &&
    'success' in responseBody &&
    !(responseBody as { success?: boolean }).success
  ) {
    throwApiError(response, responseBody);
  }

  return responseBody as T;
}

export const apiClient = {
  get: <T = unknown>(endpoint: string, options?: RequestOptions): Promise<T> =>
    fetchClient<T>(endpoint, { ...options, method: 'GET' }),
  post: <T = unknown>(
    endpoint: string,
    body?: RequestOptions['body'],
    options?: RequestOptions,
  ): Promise<T> => fetchClient<T>(endpoint, { ...options, method: 'POST', body }),
  put: <T = unknown>(
    endpoint: string,
    body?: RequestOptions['body'],
    options?: RequestOptions,
  ): Promise<T> => fetchClient<T>(endpoint, { ...options, method: 'PUT', body }),
  patch: <T = unknown>(
    endpoint: string,
    body?: RequestOptions['body'],
    options?: RequestOptions,
  ): Promise<T> => fetchClient<T>(endpoint, { ...options, method: 'PATCH', body }),
  delete: <T = unknown>(endpoint: string, options?: RequestOptions): Promise<T> =>
    fetchClient<T>(endpoint, { ...options, method: 'DELETE' }),
  upload: <T = unknown>(
    endpoint: string,
    formData: FormData,
    options?: RequestOptions,
  ): Promise<T> => fetchClient<T>(endpoint, { ...options, method: 'POST', body: formData }),
};

export default apiClient;
