import { NextRequest } from 'next/server';
import {
  PAYOUT_STEPUP_COOKIE,
  buildExpiredCookieHeader,
  getSessionTokensFromRequest,
  verifyStepUpToken,
} from '@/server/auth';
import { callWakeruUpstream, proxyToWakeru } from '@/server/wakeruApiClient';
import { jsonError } from '@/server/response';

export async function GET(req: NextRequest) {
  return proxyToWakeru(req, '/vendor/payouts');
}

async function handleProtectedPayoutMutation(req: NextRequest): Promise<Response> {
  const { accessToken, vendorToken, stepUpToken, regionCode } =
    getSessionTokensFromRequest(req);

  if (!accessToken && !vendorToken) {
    return jsonError('UNAUTHORIZED', 'Vendor authentication required', 401);
  }

  // Always resolve the live vendor subject on the server before checking step-up token
  const vendorMe = await callWakeruUpstream('/vendor/me', {
    method: 'GET',
    accessToken,
    vendorToken,
    regionCode,
  });

  if (vendorMe.status >= 400 || !vendorMe.data?.success) {
    return jsonError('UNAUTHORIZED', 'Vendor session invalid or expired', 401);
  }

  const vendorProfile = vendorMe.data?.data || vendorMe.data;
  const vendorId = String(vendorProfile?.id || vendorProfile?.vendorId || '');

  if (!vendorId || !verifyStepUpToken(stepUpToken, vendorId)) {
    return jsonError(
      'STEP_UP_REQUIRED',
      'Server-side step-up verification is required before modifying payout bank or UPI details.',
      403,
    );
  }

  const rawBody = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  // Strip any BFF step-up metadata before forwarding to wakeru updatePayoutSettingsSchema
  const cleanPayload: Record<string, unknown> = { ...rawBody };
  delete cleanPayload.stepUpPassword;
  delete cleanPayload.confirmPhrase;
  delete cleanPayload.confirmEmail;

  const upstream = await callWakeruUpstream('/vendor/payouts', {
    method: req.method,
    body: cleanPayload,
    accessToken,
    vendorToken,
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
  // Consume the single-use/short-lived step-up cookie on successful mutation
  if (upstream.status < 400) {
    headers.append('Set-Cookie', buildExpiredCookieHeader(PAYOUT_STEPUP_COOKIE, true));
  }

  return new Response(JSON.stringify(upstream.data || {}), {
    status: upstream.status,
    headers,
  });
}

export async function PUT(req: NextRequest) {
  return handleProtectedPayoutMutation(req);
}

export async function PATCH(req: NextRequest) {
  return handleProtectedPayoutMutation(req);
}
