import { NextRequest } from 'next/server';
import { proxyToWakeru } from '@/server/wakeruApiClient';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return proxyToWakeru(req, `/vendor/reservations/${id}/complete`);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return proxyToWakeru(req, `/vendor/reservations/${id}/complete`);
}
