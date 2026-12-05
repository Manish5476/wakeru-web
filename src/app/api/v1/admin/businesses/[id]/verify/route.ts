import { NextRequest } from 'next/server';
import { verifyAdminFromTokens } from '@/server/adminGuard';
import { getSessionTokensFromRequest } from '@/server/auth';
import { jsonError } from '@/server/response';
import { callWakeruUpstream } from '@/server/wakeruApiClient';

async function forwardVerify(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const tokens = getSessionTokensFromRequest(req);
  const check = await verifyAdminFromTokens(tokens);
  if (!check.authorized) {
    if (check.status === 401) {
      return jsonError('UNAUTHORIZED', 'Admin sign-in is required.', 401);
    }
    if (check.status === 403) {
      return jsonError(
        'ADMIN_FORBIDDEN',
        'Administrator privileges are required for this endpoint.',
        403,
      );
    }
    return jsonError(
      'UPSTREAM_UNAVAILABLE',
      'Unable to verify admin privileges with upstream authentication.',
      502,
    );
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const upstream = await callWakeruUpstream(`/admin/businesses/${id}/verify`, {
    method: 'PATCH',
    body,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    vendorToken: tokens.vendorToken,
    regionCode: tokens.regionCode,
    idempotencyKey: req.headers.get('idempotency-key') || undefined,
  });
  return new Response(JSON.stringify(upstream.data || {}), {
    status: upstream.status,
    headers: {
      'Content-Type': 'application/json',
      'X-Region-Code': tokens.regionCode,
    },
  });
}

export const PATCH = forwardVerify;
export const POST = forwardVerify;
