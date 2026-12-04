import { NextRequest } from 'next/server';
import {
  clearAllSessionCookieHeaders,
  normalizeRegionCode,
} from '@/server/auth';
import { buildAuthSessionResponse } from '@/server/sessionResponse';
import { callWakeruUpstream } from '@/server/wakeruApiClient';
import { jsonError } from '@/server/response';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (typeof body?.idToken !== 'string' || !body.idToken) {
      return jsonError('VALIDATION_ERROR', 'Firebase idToken is required', 400);
    }

    const regionCode = normalizeRegionCode(request.headers.get('x-region-code'));
    const upstream = await callWakeruUpstream('/auth/register', {
      method: 'POST',
      body: { idToken: body.idToken, metadata: body.metadata },
      regionCode,
    });
    if (upstream.status >= 400 || !upstream.data?.success) {
      const headers = new Headers({ 'Content-Type': 'application/json' });
      if (upstream.status === 401) {
        for (const cookie of clearAllSessionCookieHeaders()) {
          headers.append('Set-Cookie', cookie);
        }
      }
      return new Response(JSON.stringify(upstream.data), {
        status: upstream.status || 400,
        headers,
      });
    }

    const payload = (upstream.data.data || upstream.data) as Record<string, unknown>;
    if (
      (payload.tokens && typeof payload.tokens === 'object') ||
      typeof payload.accessToken === 'string'
    ) {
      return buildAuthSessionResponse(payload, regionCode);
    }

    const sanitizedPayload = { ...payload };
    delete sanitizedPayload.refreshToken;
    delete sanitizedPayload.tokens;
    delete sanitizedPayload.accessToken;
    return Response.json({ success: true, data: sanitizedPayload });
  } catch (error) {
    return jsonError(
      'INTERNAL_ERROR',
      error instanceof Error ? error.message : 'Registration failed',
      500,
    );
  }
}
