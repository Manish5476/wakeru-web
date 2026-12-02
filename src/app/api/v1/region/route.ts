import { NextRequest } from 'next/server';
import {
  REGION_COOKIE,
  SUPPORTED_REGIONS,
  buildCookieHeader,
  getSessionTokensFromRequest,
  normalizeRegionCode,
} from '@/server/auth';
import { jsonError, jsonSuccess } from '@/server/response';

export async function GET(req: NextRequest) {
  const { regionCode } = getSessionTokensFromRequest(req);
  return jsonSuccess({ regionCode, supportedRegions: SUPPORTED_REGIONS });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const requested = String(body.regionCode || '').trim().toUpperCase();
  if (!(SUPPORTED_REGIONS as readonly string[]).includes(requested)) {
    return jsonError(
      'INVALID_REGION',
      `Region code must be one of: ${SUPPORTED_REGIONS.join(', ')}`,
      400,
    );
  }
  const regionCode = normalizeRegionCode(requested);
  const headers = new Headers({ 'Content-Type': 'application/json' });
  headers.append(
    'Set-Cookie',
    buildCookieHeader(REGION_COOKIE, regionCode, 30 * 24 * 60 * 60, false),
  );
  return new Response(
    JSON.stringify({ success: true, data: { regionCode } }),
    { status: 200, headers },
  );
}
