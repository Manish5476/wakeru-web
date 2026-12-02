import { NextRequest } from 'next/server';
import {
  clearAllSessionCookieHeaders,
  getSessionTokensFromRequest,
  VENDOR_TOKEN_COOKIE,
  buildCookieHeader,
} from '@/server/auth';
import { callWakeruUpstream } from '@/server/wakeruApiClient';
import { jsonError } from '@/server/response';

export async function GET(req: NextRequest) {
  const { accessToken, vendorToken, regionCode } = getSessionTokensFromRequest(req);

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
      regionCode,
    });

    if (meRes.status >= 400 || !meRes.data?.success) {
      for (const c of clearAllSessionCookieHeaders()) {
        resHeaders.append('Set-Cookie', c);
      }
      return new Response(
        JSON.stringify(meRes.data || { success: false, error: { code: 'UNAUTHORIZED', message: 'Session expired' } }),
        { status: meRes.status || 401, headers: resHeaders },
      );
    }

    const user = meRes.data?.data?.user || meRes.data?.user || null;
    let vendor: any = null;
    let hasVendorAccount = false;

    const vsRes = await callWakeruUpstream('/vendor/session', {
      method: 'GET',
      accessToken,
      regionCode,
    }).catch(() => null);

    const vsData = vsRes?.data?.data || vsRes?.data;
    if (vsData?.hasVendorAccount) {
      hasVendorAccount = true;
      vendor = vsData.vendor || null;
      if (vsData.token && vsData.token !== vendorToken) {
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

  // Fallback for direct vendor-only cookie session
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

  const vendor = vendorMe.data?.data || vendorMe.data;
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
