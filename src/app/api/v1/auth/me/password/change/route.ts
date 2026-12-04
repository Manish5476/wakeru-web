import { NextRequest } from 'next/server';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  buildCookieHeader,
  getSessionTokensFromRequest,
} from '@/server/auth';
import { jsonError } from '@/server/response';
import { callWakeruUpstream, getUpstreamPayload, isRecord } from '@/server/wakeruApiClient';

export async function POST(req: NextRequest) {
  const { accessToken, refreshToken, regionCode } = getSessionTokensFromRequest(req);
  if (!accessToken) {
    return jsonError('UNAUTHORIZED', 'Not authenticated', 401);
  }

  const bodyText = await req.text();
  const upstream = await callWakeruUpstream('/auth/me/password/change', {
    method: 'POST',
    body: bodyText || '{}',
    accessToken,
    refreshToken,
    regionCode,
    idempotencyKey: req.headers.get('idempotency-key') || undefined,
  });

  const headers = new Headers({
    'Content-Type': 'application/json',
    'X-Region-Code': regionCode,
  });
  for (const c of upstream.setCookieHeaders) {
    headers.append('Set-Cookie', c);
  }

  if (upstream.status >= 400 || !upstream.data?.success) {
    return new Response(JSON.stringify(upstream.data ?? {}), {
      status: upstream.status,
      headers,
    });
  }

  const payload = getUpstreamPayload(upstream.data);
  const tokens = isRecord(payload.tokens) ? payload.tokens : null;
  if (tokens && typeof tokens.accessToken === 'string') {
    headers.append('Set-Cookie', buildCookieHeader(ACCESS_TOKEN_COOKIE, tokens.accessToken));
    if (typeof tokens.refreshToken === 'string') {
      headers.append(
        'Set-Cookie',
        buildCookieHeader(REFRESH_TOKEN_COOKIE, tokens.refreshToken, 30 * 24 * 60 * 60),
      );
    }
  }

  return new Response(
    JSON.stringify({
      success: true,
      data: { user: payload.user ?? null },
    }),
    { status: upstream.status, headers },
  );
}
