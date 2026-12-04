import { NextRequest } from 'next/server';
import {
  REGION_COOKIE,
  VENDOR_TOKEN_COOKIE,
  buildCookieHeader,
  clearAllSessionCookieHeaders,
  normalizeRegionCode,
} from '@/server/auth';
import { callWakeruUpstream, getUpstreamPayload, isRecord } from '@/server/wakeruApiClient';
import { buildAuthSessionResponse } from '@/server/sessionResponse';
import { jsonError } from '@/server/response';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const regionCode = normalizeRegionCode(
      body.regionCode || req.headers.get('x-region-code'),
    );

    // 1. Firebase ID Token login (Traveler / Vendor / Admin unified identity)
    if (body.idToken) {
      const upstream = await callWakeruUpstream('/auth/login', {
        method: 'POST',
        body: { idToken: body.idToken },
        regionCode,
      });

      if (upstream.status >= 400 || !upstream.data?.success) {
        const resHeaders = new Headers({ 'Content-Type': 'application/json' });
        for (const c of clearAllSessionCookieHeaders()) {
          resHeaders.append('Set-Cookie', c);
        }
        return new Response(JSON.stringify(upstream.data || { success: false, message: 'Authentication failed' }), {
          status: upstream.status || 401,
          headers: resHeaders,
        });
      }

      const payload = getUpstreamPayload(upstream.data);
      if (payload.requires2FA === true && typeof payload.pending2faToken === 'string') {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              requires2FA: true,
              pending2faToken: payload.pending2faToken,
              regionCode,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      return buildAuthSessionResponse(payload, regionCode);
    }

    // 2. Direct Vendor email + password login against wakeru /vendor/login
    if (body.email && body.password) {
      const upstream = await callWakeruUpstream('/vendor/login', {
        method: 'POST',
        body: { email: String(body.email).trim(), password: String(body.password) },
        regionCode,
      });

      if (upstream.status >= 400 || !upstream.data?.success) {
        return new Response(JSON.stringify(upstream.data || { success: false, message: 'Invalid vendor credentials' }), {
          status: upstream.status || 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const payload = getUpstreamPayload(upstream.data);
      const vendorToken = typeof payload.token === 'string' ? payload.token : null;
      const vendor = isRecord(payload.vendor) ? payload.vendor : null;

      if (!vendorToken) {
        return jsonError('AUTH_INVALID_RESPONSE', 'Upstream vendor login did not return a token', 502);
      }

      const headers = new Headers({ 'Content-Type': 'application/json' });
      headers.append('Set-Cookie', buildCookieHeader(VENDOR_TOKEN_COOKIE, vendorToken));
      headers.append('Set-Cookie', buildCookieHeader(REGION_COOKIE, regionCode, 30 * 24 * 60 * 60, false));

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            user: vendor
              ? {
                  _id: vendor.mongoUserId || vendor.id,
                  id: vendor.id,
                  email: vendor.email,
                  name: vendor.name,
                  displayName: vendor.name,
                  role: 'business',
                }
              : null,
            vendor,
            hasVendorAccount: true,
            regionCode,
          },
        }),
        { status: 200, headers },
      );
    }

    return jsonError('VALIDATION_ERROR', 'Firebase idToken or email + password is required', 400);
  } catch (err: unknown) {
    return jsonError(
      'INTERNAL_ERROR',
      err instanceof Error ? err.message : 'Login failed',
      500,
    );
  }
}
