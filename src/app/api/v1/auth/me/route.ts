import { NextRequest } from 'next/server';
import {
  clearAllSessionCookieHeaders,
  getSessionTokensFromRequest,
  VENDOR_TOKEN_COOKIE,
  buildCookieHeader,
} from '@/server/auth';
import { callWakeruUpstream, getUpstreamPayload, isRecord } from '@/server/wakeruApiClient';
import { jsonError } from '@/server/response';

export async function GET(req: NextRequest) {
  const { accessToken, refreshToken, vendorToken, regionCode } =
    getSessionTokensFromRequest(req);

  if (!accessToken && !vendorToken) {
    return jsonError('UNAUTHORIZED', 'Not authenticated', 401);
  }

  const resHeaders = new Headers({
    'Content-Type': 'application/json',
    'X-Region-Code': regionCode,
  });

  if (accessToken) {
    const meRes = await callWakeruUpstream('/auth/me', {
      method: 'GET',
      accessToken,
      refreshToken,
      regionCode,
    });
    for (const cookie of meRes.setCookieHeaders) {
      resHeaders.append('Set-Cookie', cookie);
    }

    if (meRes.status >= 400 || !meRes.data?.success) {
      for (const c of clearAllSessionCookieHeaders()) {
        resHeaders.append('Set-Cookie', c);
      }
      return new Response(
        JSON.stringify(meRes.data || { success: false, error: { code: 'UNAUTHORIZED', message: 'Session expired' } }),
        { status: meRes.status || 401, headers: resHeaders },
      );
    }

    const user = getUpstreamPayload(meRes.data).user || null;
    let vendor: Record<string, unknown> | null = null;
    let hasVendorAccount = false;

    const vsRes = await callWakeruUpstream('/vendor/session', {
      method: 'GET',
      accessToken: meRes.accessToken || accessToken,
      refreshToken: meRes.refreshToken || refreshToken,
      regionCode,
    }).catch(() => null);

    for (const cookie of vsRes?.setCookieHeaders || []) {
      resHeaders.append('Set-Cookie', cookie);
    }
    const vsData = getUpstreamPayload(vsRes?.data);
    if (vsData.hasVendorAccount === true) {
      hasVendorAccount = true;
      vendor = isRecord(vsData.vendor) ? vsData.vendor : null;
      if (typeof vsData.token === 'string' && vsData.token !== vendorToken) {
        resHeaders.append('Set-Cookie', buildCookieHeader(VENDOR_TOKEN_COOKIE, vsData.token));
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: { user, vendor, hasVendorAccount, regionCode },
      }),
      { status: 200, headers: resHeaders },
    );
  }

  const vendorMe = await callWakeruUpstream('/vendor/me', {
    method: 'GET',
    vendorToken,
    regionCode,
  });

  if (vendorMe.status >= 400 || !vendorMe.data?.success) {
    for (const c of clearAllSessionCookieHeaders()) {
      resHeaders.append('Set-Cookie', c);
    }
    return new Response(
      JSON.stringify(vendorMe.data || { success: false, error: { code: 'UNAUTHORIZED', message: 'Vendor session expired' } }),
      { status: vendorMe.status || 401, headers: resHeaders },
    );
  }

  const vendor = getUpstreamPayload(vendorMe.data);
  return new Response(
    JSON.stringify({
      success: true,
      data: {
        user: {
          _id: vendor.mongoUserId || vendor.id,
          id: vendor.id,
          email: vendor.email,
          name: vendor.name,
          displayName: vendor.name,
          role: 'business',
        },
        vendor,
        hasVendorAccount: true,
        regionCode,
      },
    }),
    { status: 200, headers: resHeaders },
  );
}

export async function PATCH(req: NextRequest) {
  const { accessToken, refreshToken, regionCode } = getSessionTokensFromRequest(req);
  if (!accessToken) {
    return jsonError('UNAUTHORIZED', 'Not authenticated', 401);
  }

  const rawText = await req.text();
  const upstream = await callWakeruUpstream('/auth/me', {
    method: 'PATCH',
    body: rawText || '{}',
    accessToken,
    refreshToken,
    regionCode,
    idempotencyKey: req.headers.get('idempotency-key') || undefined,
  });

  const headers = new Headers({
    'Content-Type': 'application/json',
    'X-Region-Code': regionCode,
  });
  for (const cookie of upstream.setCookieHeaders) {
    headers.append('Set-Cookie', cookie);
  }

  return new Response(JSON.stringify(upstream.data ?? {}), {
    status: upstream.status,
    headers,
  });
}

export async function DELETE(req: NextRequest) {
  const { accessToken, refreshToken, regionCode } = getSessionTokensFromRequest(req);
  if (!accessToken) {
    return jsonError('UNAUTHORIZED', 'Not authenticated', 401);
  }

  const upstream = await callWakeruUpstream('/auth/me', {
    method: 'DELETE',
    accessToken,
    refreshToken,
    regionCode,
    idempotencyKey: req.headers.get('idempotency-key') || undefined,
  });

  const headers = new Headers({
    'Content-Type': 'application/json',
    'X-Region-Code': regionCode,
  });
  for (const cookie of upstream.setCookieHeaders) {
    headers.append('Set-Cookie', cookie);
  }
  if (upstream.status < 400) {
    for (const c of clearAllSessionCookieHeaders()) {
      headers.append('Set-Cookie', c);
    }
  }

  return new Response(JSON.stringify(upstream.data ?? { success: true }), {
    status: upstream.status,
    headers,
  });
}
