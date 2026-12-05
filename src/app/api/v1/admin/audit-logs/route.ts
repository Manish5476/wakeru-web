import { NextRequest } from 'next/server';
import { proxyAdminToWakeru } from '@/server/adminGuard';

export async function GET(req: NextRequest) {
  return proxyAdminToWakeru(req, '/admin/local/audit-logs');
}
