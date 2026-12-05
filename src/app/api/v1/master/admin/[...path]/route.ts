import { NextRequest } from 'next/server';
import { proxyAdminToWakeru } from '@/server/adminGuard';

async function handler(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const { path } = await params;
  const subPath = (path || []).join('/');
  return proxyAdminToWakeru(req, `/master/admin/${subPath}`);
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
