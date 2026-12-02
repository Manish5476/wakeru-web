import { NextRequest } from 'next/server';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  REGION_COOKIE,
  VENDOR_TOKEN_COOKIE,
  buildCookieHeader,
  clearAllSessionCookieHeaders,
  normalizeRegionCode,
} from '@/server/auth';
import {
  callWakeruUpstream,
  exchangeVendorToken,
} from '@/server/wakeruApiClient';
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

      const payload = upstream.data?.data || upstream.data;
      const accessToken = payload?.tokens?.accessToken || payload?.accessToken;
      const refreshToken = payload?.tokens?.refreshToken || payload?.refreshToken;
      const user = payload?.user || null;

      if (!accessToken) {
        return jsonError('AUTH_INVALID_RESPONSE', 'Upstream auth did not return an access token', 502);
      }

      const headers = new Headers({ 'Content-Type': 'application/json' });
      headers.append('Set-Cookie', buildCookieHeader(ACCESS_TOKEN_COOKIE, accessToken));
      if (refreshToken) {
        headers.append('Set-Cookie', buildCookieHeader(REFRESH_TOKEN_COOKIE, refreshToken, 30 * 24 * 60 * 60));
      }
      headers.append('Set-Cookie', buildCookieHeader(REGION_COOKIE, regionCode, 30 * 24 * 60 * 60, false));

      let vendorInfo: any = null;
      const vendorSession = await callWakeruUpstream('/vendor/session', {
        method: 'GET',
        accessToken,
        regionCode,
      }).catch(() => null);

      const sessionData = vendorSession?.data?.data || vendorSession?.data;
      if (sessionData?.token) {
        headers.append('Set-Cookie', buildCookieHeader(VENDOR_TOKEN_COOKIE, sessionData.token));
        vendorInfo = sessionData.vendor || null;
      }

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            user,
            vendor: vendorInfo,
            hasVendorAccount: Boolean(sessionData?.hasVendorAccount || vendorInfo),
            regionCode,
          },
        }),
        { status: 200, headers },
      );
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

      const payload = upstream.data?.data || upstream.data;
      const vendorToken = payload?.token;
      const vendor = payload?.vendor || null;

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
  } catch (err: any) {
    return jsonError('INTERNAL_ERROR', err?.message || 'Login failed', 500);
  }
}
