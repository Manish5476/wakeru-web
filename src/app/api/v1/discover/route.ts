import { NextRequest } from 'next/server';
import { proxyToWakeru } from '@/server/wakeruApiClient';

export async function GET(req: NextRequest) {
  return proxyToWakeru(req, '/discover/businesses/destination');
}
