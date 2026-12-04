import { NextRequest } from 'next/server';
import { normalizeRegionCode } from '@/server/auth';
import { callWakeruUpstream, getUpstreamPayload, isRecord } from '@/server/wakeruApiClient';
import { buildAuthSessionResponse } from '@/server/sessionResponse';
import { jsonError } from '@/server/response';

export async function POST(req: NextRequest) {
  try {
    const requestBody: unknown = await req.json().catch(() => ({}));
    const body = isRecord(requestBody) ? requestBody : {};
    const regionCode = normalizeRegionCode(
      (typeof body.regionCode === 'string' ? body.regionCode : null) ||
      req.headers.get('x-region-code'),
    );

    const pending2faToken = String(body.pending2faToken || '').trim();
    const code = String(body.code || '').trim();

    if (!pending2faToken || !code) {
      return jsonError(
        'VALIDATION_ERROR',
        'Two-factor token and verification code are required',
        400,
      );
    }

    const upstream = await callWakeruUpstream('/auth/2fa/verify-login', {
      method: 'POST',
      body: {
        pending2faToken,
        code,
        isBackupCode: Boolean(body.isBackupCode),
      },
      regionCode,
    });

    if (upstream.status >= 400 || !upstream.data?.success) {
      return new Response(
        JSON.stringify(
          upstream.data || { success: false, message: 'Two-factor verification failed' },
        ),
        {
          status: upstream.status || 401,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }

    const payload = getUpstreamPayload(upstream.data);
    return buildAuthSessionResponse(payload, regionCode, {
      usedBackupCode: Boolean(payload?.usedBackupCode),
      backupCodesRemaining: payload?.backupCodesRemaining,
    });
  } catch (err: unknown) {
    return jsonError(
      'INTERNAL_ERROR',
      err instanceof Error ? err.message : 'Two-factor verification failed',
      500,
    );
  }
}
