import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  REGION_COOKIE,
  VENDOR_TOKEN_COOKIE,
  buildCookieHeader,
  type SupportedRegionCode,
} from './auth';
import { callWakeruUpstream } from './wakeruApiClient';
import { jsonError } from './response';

export async function buildAuthSessionResponse(
  payload: Record<string, any>,
  regionCode: SupportedRegionCode,
  extraData: Record<string, unknown> = {},
): Promise<Response> {
  const accessToken = payload?.tokens?.accessToken || payload?.accessToken;
  const refreshToken = payload?.tokens?.refreshToken || payload?.refreshToken;
  const user = payload?.user || null;

  if (!accessToken) {
    return jsonError('AUTH_INVALID_RESPONSE', 'Upstream auth did not return an access token', 502);
  }

  const headers = new Headers({ 'Content-Type': 'application/json' });
  headers.append('Set-Cookie', buildCookieHeader(ACCESS_TOKEN_COOKIE, accessToken));
  if (refreshToken) {
    headers.append(
      'Set-Cookie',
      buildCookieHeader(REFRESH_TOKEN_COOKIE, refreshToken, 30 * 24 * 60 * 60),
    );
  }
  headers.append(
    'Set-Cookie',
    buildCookieHeader(REGION_COOKIE, regionCode, 30 * 24 * 60 * 60, false),
  );

  let vendorInfo: any = null;
  const vendorSession = await callWakeruUpstream('/vendor/session', {
    method: 'GET',
    accessToken,
    regionCode,
  }).catch(() => null);

  const sessionData = (vendorSession?.data as any)?.data || vendorSession?.data;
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
        ...extraData,
      },
    }),
    { status: 200, headers },
  );
}
