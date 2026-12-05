import { NextRequest } from 'next/server';
import { proxyToWakeru } from '@/server/wakeruApiClient';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return proxyToWakeru(req, `/expenses/trip/${encodeURIComponent(id)}`);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const rawText = await req.text();
  let nextBody = rawText;

  if (rawText) {
    try {
      const parsed: unknown = JSON.parse(rawText);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        nextBody = JSON.stringify({
          ...(parsed as Record<string, unknown>),
          tripId: (parsed as Record<string, unknown>).tripId || id,
        });
      }
    } catch {
      // Forward original raw body if non-JSON
    }
  } else {
    nextBody = JSON.stringify({ tripId: id });
  }

  const headers = new Headers(req.headers);
  if (!headers.get('content-type')) {
    headers.set('content-type', 'application/json');
  }

  const forwardedReq = new Request(req.url, {
    method: 'POST',
    headers,
    body: nextBody,
  });

  return proxyToWakeru(forwardedReq, '/expenses');
}
