import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  REGION_COOKIE,
  VENDOR_TOKEN_COOKIE,
  buildCookieHeader,
  type SupportedRegionCode,
} from './auth';
import { callWakeruUpstream, getUpstreamPayload, isRecord } from './wakeruApiClient';
import { jsonError } from './response';

export async function buildAuthSessionResponse(
  payload: Record<string, unknown>,
  regionCode: SupportedRegionCode,
  extraData: Record<string, unknown> = {},
): Promise<Response> {
  const tokenData = isRecord(payload.tokens) ? payload.tokens : {};
  const accessToken = typeof tokenData.accessToken === 'string'
    ? tokenData.accessToken
    : typeof payload.accessToken === 'string'
      ? payload.accessToken
      : null;
  const refreshToken = typeof tokenData.refreshToken === 'string'
    ? tokenData.refreshToken
    : typeof payload.refreshToken === 'string'
      ? payload.refreshToken
      : null;
  const user = payload.user || null;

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

  let vendorInfo: Record<string, unknown> | null = null;
  const vendorSession = await callWakeruUpstream('/vendor/session', {
    method: 'GET',
    accessToken,
    regionCode,
  }).catch(() => null);

  const sessionData = getUpstreamPayload(vendorSession?.data);
  if (typeof sessionData.token === 'string') {
    headers.append('Set-Cookie', buildCookieHeader(VENDOR_TOKEN_COOKIE, sessionData.token));
    vendorInfo = isRecord(sessionData.vendor) ? sessionData.vendor : null;
  }

  return new Response(
    JSON.stringify({
      success: true,
      data: {
        user,
        vendor: vendorInfo,
        hasVendorAccount: Boolean(sessionData.hasVendorAccount || vendorInfo),
        regionCode,
        ...extraData,
      },
    }),
    { status: 200, headers },
  );
}
