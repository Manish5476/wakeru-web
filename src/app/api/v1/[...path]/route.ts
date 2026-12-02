import { NextRequest } from 'next/server';
import { proxyToWakeru } from '@/server/wakeruApiClient';

async function handler(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const { path } = await context.params;
  const targetPath = `/${(path || []).join('/')}`;
  return proxyToWakeru(req, targetPath);
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
