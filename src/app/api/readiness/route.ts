import { proxyPublicHealthCheck } from '@/server/healthProxy';

export async function GET() {
  return proxyPublicHealthCheck('/readiness');
}
