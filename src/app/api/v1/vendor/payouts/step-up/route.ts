import { NextRequest } from 'next/server';
import {
  PAYOUT_STEPUP_COOKIE,
  buildCookieHeader,
  getSessionTokensFromRequest,
  signStepUpToken,
} from '@/server/auth';
import { callWakeruUpstream, getUpstreamPayload, isRecord } from '@/server/wakeruApiClient';
import { jsonError } from '@/server/response';

/**
 * POST /api/v1/vendor/payouts/step-up
 * Server-side step-up verification prior to mutating VendorPayoutAccount.
 * Requires either:
 *  - `password` re-verified upstream against `/vendor/login` for the current vendor email, OR
 *  - `idToken` re-verified upstream against `/auth/login` matching the current user email, OR
 *  - when passwordless SSO is active, exact `confirmEmail` match against live upstream identity + `confirmPhrase === 'CONFIRM'`.
 */
export async function POST(req: NextRequest) {
  const { accessToken, vendorToken, regionCode } = getSessionTokensFromRequest(req);
  if (!accessToken && !vendorToken) {
    return jsonError('UNAUTHORIZED', 'Authentication required for payout step-up verification', 401);
  }

  const vendorRes = await callWakeruUpstream('/vendor/me', {
    method: 'GET',
    accessToken,
    vendorToken,
    regionCode,
  });

  if (vendorRes.status >= 400 || !vendorRes.data?.success) {
    return jsonError('UNAUTHORIZED', 'Valid vendor session required for step-up verification', 401);
  }

  const vendorProfile = getUpstreamPayload(vendorRes.data);
  const vendorId = vendorProfile?.id || vendorProfile?.vendorId;
  const vendorEmail = typeof vendorProfile.email === 'string'
    ? vendorProfile.email.trim().toLowerCase()
    : '';

  if (typeof vendorId !== 'string' || !vendorId) {
    return jsonError('UNAUTHORIZED', 'Vendor identity could not be verified', 401);
  }

  const body = await req.json().catch(() => ({}));
  let verified = false;

  if (body.idToken) {
    const authRes = await callWakeruUpstream('/auth/login', {
      method: 'POST',
      body: { idToken: body.idToken },
      regionCode,
    });
    const authUser = getUpstreamPayload(authRes.data).user;
    if (
      authRes.status < 400 &&
      authRes.data?.success &&
      (!vendorEmail || (
        isRecord(authUser) &&
        typeof authUser.email === 'string' &&
        authUser.email.trim().toLowerCase() === vendorEmail
      ))
    ) {
      verified = true;
    }
  } else if (body.password && vendorEmail) {
    const loginRes = await callWakeruUpstream('/vendor/login', {
      method: 'POST',
      body: { email: vendorEmail, password: String(body.password) },
      regionCode,
    });
    if (loginRes.status < 400 && loginRes.data?.success) {
      verified = true;
    }
  } else if (
    body.confirmEmail &&
    String(body.confirmEmail).trim().toLowerCase() === vendorEmail &&
    String(body.confirmPhrase || '').trim().toUpperCase() === 'CONFIRM'
  ) {
    verified = true;
  }

  if (!verified) {
    return jsonError(
      'STEP_UP_FAILED',
      'Step-up verification failed. Confirm your registered vendor email and type CONFIRM, or provide your password/re-auth token.',
      403,
    );
  }

  const signed = signStepUpToken(String(vendorId));
  const headers = new Headers({
    'Content-Type': 'application/json',
    'X-Region-Code': regionCode,
  });
  for (const c of vendorRes.setCookieHeaders) {
    headers.append('Set-Cookie', c);
  }
  headers.append('Set-Cookie', buildCookieHeader(PAYOUT_STEPUP_COOKIE, signed, 5 * 60, true));

  return new Response(
    JSON.stringify({
      success: true,
      data: { verified: true, expiresInSeconds: 300 },
    }),
    { status: 200, headers },
  );
}
