import { NextRequest } from 'next/server';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  REGION_COOKIE,
  buildCookieHeader,
  clearAllSessionCookieHeaders,
  getSessionTokensFromRequest,
} from '@/server/auth';
import { refreshSessionTokens } from '@/server/wakeruApiClient';

export async function POST(request: NextRequest) {
  const { refreshToken, regionCode } = getSessionTokensFromRequest(request);
  if (!refreshToken) {
    return Response.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: 'No refresh session is available.' } },
      { status: 401 },
    );
  }

  const result = await refreshSessionTokens(refreshToken, regionCode);
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (result.tokens) {
    headers.append('Set-Cookie', buildCookieHeader(ACCESS_TOKEN_COOKIE, result.tokens.accessToken));
    headers.append(
      'Set-Cookie',
      buildCookieHeader(
        REFRESH_TOKEN_COOKIE,
        result.tokens.refreshToken || refreshToken,
        30 * 24 * 60 * 60,
      ),
    );
    headers.append(
      'Set-Cookie',
      buildCookieHeader(REGION_COOKIE, regionCode, 30 * 24 * 60 * 60, false),
    );
    return new Response(JSON.stringify({ success: true, data: { refreshed: true } }), {
      status: 200,
      headers,
    });
  }

  if (result.status === 401 || result.status === 403) {
    for (const cookie of clearAllSessionCookieHeaders()) {
      headers.append('Set-Cookie', cookie);
    }
  }

  return new Response(JSON.stringify(result.data), {
    status: result.status,
    headers,
  });
}
