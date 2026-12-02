import { NextRequest } from 'next/server';
import { callWakeruUpstream } from '@/server/wakeruApiClient';
import { getSessionTokensFromRequest } from '@/server/auth';

async function forwardVerify(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const { accessToken, regionCode } = getSessionTokensFromRequest(req);
  const body = await req.json().catch(() => ({}));
  const upstream = await callWakeruUpstream(`/admin/businesses/${id}/verify`, {
    method: 'PATCH',
    body,
    accessToken,
    regionCode,
    idempotencyKey: req.headers.get('idempotency-key') || undefined,
  });
  return new Response(JSON.stringify(upstream.data || {}), {
    status: upstream.status,
    headers: { 'Content-Type': 'application/json', 'X-Region-Code': regionCode },
  });
}

export const PATCH = forwardVerify;
export const POST = forwardVerify;
