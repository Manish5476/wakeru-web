import { NextRequest } from 'next/server';
import {
  clearAllSessionCookieHeaders,
  getSessionTokensFromRequest,
} from '@/server/auth';
import { callWakeruUpstream } from '@/server/wakeruApiClient';

export async function POST(req: NextRequest) {
  const { accessToken, refreshToken, regionCode } = getSessionTokensFromRequest(req);

  if (accessToken || refreshToken) {
    await callWakeruUpstream('/auth/logout', {
      method: 'POST',
      body: refreshToken ? { refreshToken } : {},
      accessToken,
      regionCode,
    }).catch(() => null);
  }

  const headers = new Headers({ 'Content-Type': 'application/json' });
  for (const c of clearAllSessionCookieHeaders()) {
    headers.append('Set-Cookie', c);
  }

  return new Response(JSON.stringify({ success: true, data: { loggedOut: true } }), {
    status: 200,
    headers,
  });
}
