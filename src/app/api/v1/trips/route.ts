import { NextRequest } from 'next/server';
import { proxyToWakeru } from '@/server/wakeruApiClient';

export async function GET(req: NextRequest) {
  return proxyToWakeru(req, '/trips');
}

export async function POST(req: NextRequest) {
  return proxyToWakeru(req, '/trips');
}
