import { NextRequest } from 'next/server';
import { proxyToWakeru } from '@/server/wakeruApiClient';

export async function GET(req: NextRequest) {
  return proxyToWakeru(req, '/vendor/me');
}

export async function PATCH(req: NextRequest) {
  return proxyToWakeru(req, '/vendor/me');
}
