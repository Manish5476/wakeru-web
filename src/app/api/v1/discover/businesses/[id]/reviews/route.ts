import { NextRequest } from 'next/server';
import { proxyToWakeru } from '@/server/wakeruApiClient';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return proxyToWakeru(req, `/discover/businesses/${id}/reviews`);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return proxyToWakeru(req, `/discover/businesses/${id}/reviews`);
}
