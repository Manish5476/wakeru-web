import { getUpstreamApiBaseUrl } from './wakeruApiClient';

export type PublicHealthEndpoint = '/health' | '/readiness' | '/ws-health';

/**
 * Proxies public backend health probes (`/health`, `/readiness`, `/ws-health`)
 * without forwarding user session cookies or Authorization headers.
 */
export async function proxyPublicHealthCheck(
  endpoint: PublicHealthEndpoint,
): Promise<Response> {
  const origin = new URL(getUpstreamApiBaseUrl()).origin;
  const targetUrl = `${origin}${endpoint}`;

  try {
    const upstream = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(8_000),
    });

    const text = await upstream.text();
    let payload: unknown;
    try {
      payload = text ? JSON.parse(text) : { status: upstream.ok ? 'healthy' : 'unhealthy' };
    } catch {
      payload = { status: upstream.ok ? 'healthy' : 'unhealthy', detail: text };
    }

    return new Response(JSON.stringify(payload), {
      status: upstream.status,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (err: unknown) {
    return new Response(
      JSON.stringify({
        success: false,
        status: 'unreachable',
        error: {
          code: 'UPSTREAM_UNAVAILABLE',
          message: err instanceof Error ? err.message : 'Health probe failed',
        },
      }),
      {
        status: 503,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      },
    );
  }
}
