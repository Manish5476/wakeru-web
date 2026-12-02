import crypto from 'crypto';
import type { NextRequest } from 'next/server';

export const ACCESS_TOKEN_COOKIE = 'wakeru_access_token';
export const REFRESH_TOKEN_COOKIE = 'wakeru_refresh_token';
export const VENDOR_TOKEN_COOKIE = 'wakeru_vendor_token';
export const REGION_COOKIE = 'wakeru_region_code';
export const PAYOUT_STEPUP_COOKIE = 'wakeru_payout_stepup';

export const SUPPORTED_REGIONS = ['IN', 'US', 'EU', 'SEA'] as const;
export type SupportedRegionCode = (typeof SUPPORTED_REGIONS)[number];

const STEPUP_TTL_SECONDS = 5 * 60; // 5 minutes

function getServerSigningSecret(): string {
  const configured = process.env.WAKERU_BFF_SECRET || process.env.AUTH_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }
  return 'wakeru_bff_ephemeral_dev_secret_change_in_prod';
}

export function normalizeRegionCode(input?: string | null): SupportedRegionCode {
  const upper = (input || '').trim().toUpperCase();
  if ((SUPPORTED_REGIONS as readonly string[]).includes(upper)) {
    return upper as SupportedRegionCode;
  }
  return 'IN';
}

export function parseCookies(cookieHeader?: string | null): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const rawVal = part.slice(eqIdx + 1).trim();
    try {
      result[key] = decodeURIComponent(rawVal);
    } catch {
      result[key] = rawVal;
    }
  }
  return result;
}

export function buildCookieHeader(
  name: string,
  value: string,
  maxAgeSeconds = 7 * 24 * 60 * 60,
  httpOnly = true,
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
  ];
  if (httpOnly) parts.push('HttpOnly');
  if (process.env.NODE_ENV === 'production') {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function buildExpiredCookieHeader(name: string, httpOnly = true): string {
  return buildCookieHeader(name, '', 0, httpOnly);
}

export function clearAllSessionCookieHeaders(): string[] {
  return [
    buildExpiredCookieHeader(ACCESS_TOKEN_COOKIE, true),
    buildExpiredCookieHeader(REFRESH_TOKEN_COOKIE, true),
    buildExpiredCookieHeader(VENDOR_TOKEN_COOKIE, true),
    buildExpiredCookieHeader(PAYOUT_STEPUP_COOKIE, true),
  ];
}

export function extractBearerToken(request: Request): string | null {
  const authHeader =
    request.headers.get('authorization') || request.headers.get('Authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    return token || null;
  }
  return null;
}

export function getSessionTokensFromRequest(request: Request | NextRequest): {
  accessToken: string | null;
  refreshToken: string | null;
  vendorToken: string | null;
  stepUpToken: string | null;
  regionCode: SupportedRegionCode;
} {
  const cookies = parseCookies(request.headers.get('cookie'));
  const bearer = extractBearerToken(request);
  const headerRegion =
    request.headers.get('x-region-code') || request.headers.get('X-Region-Code');

  return {
    accessToken: bearer || cookies[ACCESS_TOKEN_COOKIE] || null,
    refreshToken: cookies[REFRESH_TOKEN_COOKIE] || null,
    vendorToken: cookies[VENDOR_TOKEN_COOKIE] || null,
    stepUpToken: cookies[PAYOUT_STEPUP_COOKIE] || null,
    regionCode: normalizeRegionCode(headerRegion || cookies[REGION_COOKIE]),
  };
}

/**
 * Signs a short-lived HMAC token bound to a specific user/vendor subject after
 * server-side step-up verification prior to VendorPayoutAccount mutations.
 */
export function signStepUpToken(subjectId: string, ttlSeconds = STEPUP_TTL_SECONDS): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = Buffer.from(JSON.stringify({ sub: subjectId, exp }), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getServerSigningSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

/**
 * Verifies a server-signed step-up cookie token using constant-time HMAC comparison.
 */
export function verifyStepUpToken(token: string | null | undefined, expectedSubjectId?: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getServerSigningSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      sub?: string;
      exp?: number;
    };
    const now = Math.floor(Date.now() / 1000);
    if (!parsed.exp || parsed.exp < now) return false;
    if (expectedSubjectId && parsed.sub !== expectedSubjectId) return false;
    return Boolean(parsed.sub);
  } catch {
    return false;
  }
}
