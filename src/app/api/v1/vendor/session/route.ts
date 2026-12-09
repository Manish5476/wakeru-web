import { NextRequest } from 'next/server';
import {
  VENDOR_TOKEN_COOKIE,
  buildCookieHeader,
  getSessionTokensFromRequest,
} from '@/server/auth';
import { callWakeruUpstream, getUpstreamPayload } from '@/server/wakeruApiClient';
import { jsonError } from '@/server/response';

export async function GET(req: NextRequest) {
  const { accessToken, refreshToken, vendorToken, regionCode } = getSessionTokensFromRequest(req);
  if (!accessToken) {
    if (vendorToken) {
      const meRes = await callWakeruUpstream('/vendor/me', {
        method: 'GET',
        vendorToken,
        regionCode,
      });
      if (meRes.status < 400 && meRes.data?.success) {
        const vendorPayload = getUpstreamPayload(meRes.data);
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              hasVendorAccount: true,
              vendor: vendorPayload,
              vendorRegistrationEnabled: true,
            },
          }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json',
              'X-Region-Code': regionCode,
            },
          },
        );
      }
    }
    return jsonError('UNAUTHORIZED', 'User authentication required', 401);
  }

  const upstream = await callWakeruUpstream('/vendor/session', {
    method: 'GET',
    accessToken,
    refreshToken,
    regionCode,
  });

  const headers = new Headers({
    'Content-Type': 'application/json',
    'X-Region-Code': regionCode,
  });
  for (const c of upstream.setCookieHeaders) {
    headers.append('Set-Cookie', c);
  }

  const payload = getUpstreamPayload(upstream.data);
  if (upstream.status < 400 && typeof payload.token === 'string') {
    headers.append('Set-Cookie', buildCookieHeader(VENDOR_TOKEN_COOKIE, payload.token));
    // Keep vendor token HttpOnly and do not expose token string in JSON response
    const safeData = { ...(payload as Record<string, unknown>) };
    delete safeData.token;
    return new Response(
      JSON.stringify({ success: true, data: { ...safeData, hasVendorAccount: true } }),
      { status: upstream.status, headers },
    );
  }

  return new Response(JSON.stringify(upstream.data || {}), {
    status: upstream.status,
    headers,
  });
}

export async function POST(req: NextRequest) {
  const { accessToken, refreshToken, regionCode } = getSessionTokensFromRequest(req);
  if (!accessToken) {
    return jsonError('UNAUTHORIZED', 'User authentication required to switch or onboard vendor session', 401);
  }

  const body = await req.json().catch(() => ({}));
  const upstream = await callWakeruUpstream('/vendor/session', {
    method: 'POST',
    body,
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

  const payload = getUpstreamPayload(upstream.data);
  if (upstream.status < 400 && typeof payload.token === 'string') {
    headers.append('Set-Cookie', buildCookieHeader(VENDOR_TOKEN_COOKIE, payload.token));
    const safeData = { ...(payload as Record<string, unknown>) };
    delete safeData.token;
    return new Response(
      JSON.stringify({ success: true, data: { ...safeData, hasVendorAccount: true } }),
      { status: upstream.status, headers },
    );
  }

  return new Response(JSON.stringify(upstream.data || {}), {
    status: upstream.status,
    headers,
  });
}
