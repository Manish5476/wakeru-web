import { NextRequest } from 'next/server';
import { callWakeruUpstream } from '@/server/wakeruApiClient';
import { getSessionTokensFromRequest } from '@/server/auth';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { accessToken, vendorToken, regionCode } = getSessionTokensFromRequest(req);
  const body = await req.json().catch(() => ({}));
  const upstream = await callWakeruUpstream(`/vendor/booking-requests/${id}`, {
    method: 'PATCH',
    body: {
      ...body,
      action: 'decline',
      reason: body.reason || body.rejectionReason || 'Dates unavailable',
    },
    accessToken,
    vendorToken,
    regionCode,
    idempotencyKey: req.headers.get('idempotency-key') || undefined,
  });
  return new Response(JSON.stringify(upstream.data || {}), {
    status: upstream.status,
    headers: { 'Content-Type': 'application/json', 'X-Region-Code': regionCode },
  });
}
