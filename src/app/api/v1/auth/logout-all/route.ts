import { NextRequest } from 'next/server';
import {
  clearAllSessionCookieHeaders,
  getSessionTokensFromRequest,
} from '@/server/auth';
import { callWakeruUpstream } from '@/server/wakeruApiClient';

export async function POST(req: NextRequest) {
  const { accessToken, regionCode } = getSessionTokensFromRequest(req);

  if (accessToken) {
    await callWakeruUpstream('/auth/logout-all', {
      method: 'POST',
      body: {},
      accessToken,
      regionCode,
      idempotencyKey: req.headers.get('idempotency-key') || undefined,
    }).catch(() => null);
  }

  const headers = new Headers({ 'Content-Type': 'application/json' });
  for (const c of clearAllSessionCookieHeaders()) {
    headers.append('Set-Cookie', c);
  }

  return new Response(JSON.stringify({ success: true, data: { loggedOutAll: true } }), {
    status: 200,
    headers,
  });
}
