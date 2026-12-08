import { NextRequest } from 'next/server';
import { serverEnv } from '@/env/server';
import { getSessionTokensFromRequest } from '@/server/auth';
import { verifyAdminFromTokens } from '@/server/adminGuard';
import { jsonError } from '@/server/response';

async function handler(
  request: NextRequest,
  { params }: { params: Promise<{ path?: string[] }> },
): Promise<Response> {
  const check = await verifyAdminFromTokens(getSessionTokensFromRequest(request));
  if (!check.authorized) {
    if (check.status === 401) {
      return jsonError('UNAUTHORIZED', 'Admin sign-in is required.', 401);
    }
    if (check.status === 403) {
      return jsonError(
        'ADMIN_FORBIDDEN',
        'Administrator privileges are required for this endpoint.',
        403,
      );
    }
    return jsonError(
      'UPSTREAM_UNAVAILABLE',
      'Unable to verify admin privileges with upstream authentication.',
      502,
    );
  }

  const { path = [] } = await params;
  if (path.some((segment) => segment === '.' || segment === '..')) {
    return jsonError('INVALID_PATH', 'Invalid API documentation path.', 400);
  }

  const docsPath = path.map((segment) => encodeURIComponent(segment)).join('/');
  const requestUrl = new URL(request.url);
  const upstreamUrl = new URL(
    `/api-docs/${docsPath}${requestUrl.search}`,
    serverEnv.WAKERU_API_BASE_URL,
  );

  try {
    const upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers: { Accept: request.headers.get('accept') || '*/*' },
      cache: 'no-store',
    });
    const headers = new Headers();
    for (const header of ['content-type', 'cache-control', 'etag', 'last-modified']) {
      const value = upstream.headers.get(header);
      if (value) headers.set(header, value);
    }
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(request.method === 'HEAD' ? null : upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch (error) {
    return jsonError(
      'UPSTREAM_UNAVAILABLE',
      error instanceof Error ? error.message : 'Unable to load API documentation.',
      502,
    );
  }
}

export const GET = handler;
export const HEAD = handler;
