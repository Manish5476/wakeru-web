import {
  ACCESS_TOKEN_COOKIE,
  VENDOR_TOKEN_COOKIE,
  buildCookieHeader,
  buildExpiredCookieHeader,
  getSessionTokensFromRequest,
  normalizeRegionCode,
  type SupportedRegionCode,
} from './auth';

export class UpstreamApiError extends Error {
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
    this.name = 'UpstreamApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Safely converts a stringified BigInt minor-unit integer (paise/cents) to major currency units.
 */
export function formatMinorBigIntToMajor(val?: string | number | bigint | null): number {
  if (val === undefined || val === null || val === '') return 0;
  try {
    if (typeof val === 'bigint') {
      return Number(val) / 100;
    }
    const clean = String(val).trim().split('.')[0] || '0';
    return Number(BigInt(clean)) / 100;
  } catch {
    const num = Number(val);
    return Number.isFinite(num) ? num / 100 : 0;
  }
}

export function getUpstreamApiBaseUrl(): string {
  const configured =
    process.env.WAKERU_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
  if (configured && /^https?:\/\//i.test(configured.trim())) {
    return configured.trim().replace(/\/+$/, '');
  }
  return 'https://wakeru.onrender.com/api/v1';
}

export function isVendorScopedPath(apiPath: string): boolean {
  const normalized = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  return (
    normalized.startsWith('/vendor/') ||
    normalized === '/vendor'
  );
}

export function isPublicVendorAuthPath(apiPath: string): boolean {
  const normalized = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  return (
    normalized === '/vendor/login' ||
    normalized === '/vendor/register' ||
    normalized === '/vendor/session' ||
    normalized === '/vendor/onboard'
  );
}

export interface UpstreamCallOptions {
  method?: string;
  body?: BodyInit | Record<string, unknown> | null;
  headers?: Record<string, string>;
  regionCode?: SupportedRegionCode;
  accessToken?: string | null;
  vendorToken?: string | null;
  idempotencyKey?: string;
  queryString?: string;
}

export interface UpstreamCallResult<T = unknown> {
  status: number;
  data: T;
  setCookieHeaders: string[];
}

/**
 * Exchanges a user accessToken for a scoped vendor JWT via `POST /api/v1/vendor/session`
 * and returns `{ vendorToken, vendor }` or `null` if unavailable.
 */
export async function exchangeVendorToken(
  accessToken: string,
  regionCode: SupportedRegionCode,
): Promise<{ token: string; vendor: any } | null> {
  const baseUrl = getUpstreamApiBaseUrl();
  const res = await fetch(`${baseUrl}/vendor/session`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
      'X-Region-Code': regionCode,
    },
    body: JSON.stringify({}),
    cache: 'no-store',
  });

  if (!res.ok) return null;
  const json = (await res.json().catch(() => null)) as any;
  const payload = json?.data || json;
  if (payload?.token) {
    return { token: String(payload.token), vendor: payload.vendor || null };
  }
  return null;
}

/**
 * Calls the upstream `wakeru` Express API using namespace-aware token routing:
 * - `/vendor/*` routes use `vendorToken` (auto-exchanging `accessToken` via `POST /vendor/session` if missing/expired)
 * - `/admin/*`, `/discover/*`, `/master/*`, `/auth/*`, `/trips/*` routes use `accessToken`
 * Clears HttpOnly session cookies cleanly when an unrecoverable 401 is returned.
 */
export async function callWakeruUpstream<T = any>(
  apiPath: string,
  options: UpstreamCallOptions = {},
): Promise<UpstreamCallResult<T>> {
  const cleanPath = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  const method = (options.method || 'GET').toUpperCase();
  const regionCode = normalizeRegionCode(options.regionCode);
  const baseUrl = getUpstreamApiBaseUrl();
  const targetUrl = `${baseUrl}${cleanPath}${options.queryString || ''}`;

  const setCookieHeaders: string[] = [];
  const vendorScoped = isVendorScopedPath(cleanPath) && !isPublicVendorAuthPath(cleanPath);

  let activeVendorToken = options.vendorToken || null;
  const activeAccessToken = options.accessToken || null;

  if (vendorScoped && !activeVendorToken && activeAccessToken) {
    const exchanged = await exchangeVendorToken(activeAccessToken, regionCode);
    if (exchanged?.token) {
      activeVendorToken = exchanged.token;
      setCookieHeaders.push(buildCookieHeader(VENDOR_TOKEN_COOKIE, exchanged.token));
    }
  }

  const executeFetch = async (tokenToSend: string | null) => {
    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');
    headers.set('X-Region-Code', regionCode);

    const isFormData =
      typeof FormData !== 'undefined' && options.body instanceof FormData;
    if (!isFormData && options.body !== undefined && options.body !== null && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !headers.has('Idempotency-Key')) {
      headers.set('Idempotency-Key', options.idempotencyKey || crypto.randomUUID());
    }

    if (tokenToSend) {
      headers.set('Authorization', `Bearer ${tokenToSend}`);
    }

    let serializedBody: BodyInit | undefined;
    if (options.body !== undefined && options.body !== null && !['GET', 'HEAD'].includes(method)) {
      serializedBody =
        typeof options.body === 'string' ||
        isFormData ||
        options.body instanceof ArrayBuffer ||
        options.body instanceof Uint8Array
          ? (options.body as BodyInit)
          : JSON.stringify(options.body);
    }

    return fetch(targetUrl, {
      method,
      headers,
      body: serializedBody,
      cache: 'no-store',
    });
  };

  let tokenUsed = vendorScoped ? activeVendorToken : activeAccessToken;
  let upstreamRes = await executeFetch(tokenUsed);

  // Retry once on vendor 401 by re-exchanging accessToken for a fresh vendorToken
  if (upstreamRes.status === 401 && vendorScoped && activeAccessToken) {
    const refreshed = await exchangeVendorToken(activeAccessToken, regionCode);
    if (refreshed?.token) {
      tokenUsed = refreshed.token;
      setCookieHeaders.push(buildCookieHeader(VENDOR_TOKEN_COOKIE, refreshed.token));
      upstreamRes = await executeFetch(tokenUsed);
    }
  }

  if (upstreamRes.status === 401) {
    if (vendorScoped) {
      setCookieHeaders.push(buildExpiredCookieHeader(VENDOR_TOKEN_COOKIE));
    } else {
      setCookieHeaders.push(buildExpiredCookieHeader(ACCESS_TOKEN_COOKIE));
    }
  }

  let data: any = null;
  if (upstreamRes.status !== 204) {
    const text = await upstreamRes.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { success: upstreamRes.ok, message: text };
      }
    }
  }

  return {
    status: upstreamRes.status,
    data: data as T,
    setCookieHeaders,
  };
}

export const wakeruApiClient = {
  get: <T = any>(path: string, opts?: Omit<UpstreamCallOptions, 'method'>) =>
    callWakeruUpstream<T>(path, { ...opts, method: 'GET' }),
  post: <T = any>(path: string, body?: UpstreamCallOptions['body'], opts?: Omit<UpstreamCallOptions, 'method' | 'body'>) =>
    callWakeruUpstream<T>(path, { ...opts, method: 'POST', body }),
  put: <T = any>(path: string, body?: UpstreamCallOptions['body'], opts?: Omit<UpstreamCallOptions, 'method' | 'body'>) =>
    callWakeruUpstream<T>(path, { ...opts, method: 'PUT', body }),
  patch: <T = any>(path: string, body?: UpstreamCallOptions['body'], opts?: Omit<UpstreamCallOptions, 'method' | 'body'>) =>
    callWakeruUpstream<T>(path, { ...opts, method: 'PATCH', body }),
  delete: <T = any>(path: string, opts?: Omit<UpstreamCallOptions, 'method'>) =>
    callWakeruUpstream<T>(path, { ...opts, method: 'DELETE' }),
};

/**
 * Proxies an incoming Next.js App Router request transparently to `wakeru` Express API.
 */
export async function proxyToWakeru(request: Request, explicitPath?: string): Promise<Response> {
  try {
    const reqUrl = new URL(request.url);
    const derivedPath =
      explicitPath || reqUrl.pathname.replace(/^\/api\/v1/, '') || '/';
    const { accessToken, vendorToken, regionCode } = getSessionTokensFromRequest(request);

    const contentType = request.headers.get('content-type') || '';
    const idempotencyKey = request.headers.get('idempotency-key') || undefined;

    let body: BodyInit | Record<string, unknown> | null = null;
    const forwardHeaders: Record<string, string> = {};

    if (!['GET', 'HEAD'].includes(request.method.toUpperCase())) {
      if (contentType.includes('multipart/form-data')) {
        body = await request.formData();
      } else {
        const rawText = await request.text();
        if (rawText) {
          body = rawText;
          forwardHeaders['Content-Type'] = contentType || 'application/json';
        }
      }
    }

    const upstream = await callWakeruUpstream(derivedPath, {
      method: request.method,
      body,
      headers: forwardHeaders,
      queryString: reqUrl.search,
      regionCode,
      accessToken,
      vendorToken,
      idempotencyKey,
    });

    const resHeaders = new Headers({
      'Content-Type': 'application/json',
      'X-Region-Code': regionCode,
    });
    for (const cookieHdr of upstream.setCookieHeaders) {
      resHeaders.append('Set-Cookie', cookieHdr);
    }

    if (upstream.status === 204) {
      return new Response(null, { status: 204, headers: resHeaders });
    }

    return new Response(JSON.stringify(upstream.data ?? {}), {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: {
          code: 'UPSTREAM_UNAVAILABLE',
          message: err?.message || 'Failed to reach Wakeru upstream API',
        },
      }),
      {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }
}
