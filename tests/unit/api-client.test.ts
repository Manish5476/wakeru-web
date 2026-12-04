import test from 'node:test';
import assert from 'node:assert/strict';
import { APIError, apiClient } from '../../src/api/client.ts';

const originalFetch = globalThis.fetch;
const originalWindow = globalThis.window;

function installBrowserLocation() {
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { location: { origin: 'https://wakeru.test' } },
  });
}

test.afterEach(() => {
  globalThis.fetch = originalFetch;
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: originalWindow,
  });
});

test('GET requests use the same-origin BFF, cookies, and no mutation key', async () => {
  installBrowserLocation();
  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;
  globalThis.fetch = (async (input, init) => {
    capturedUrl = String(input);
    capturedInit = init;
    return Response.json({ success: true, data: [{ id: 'trip-1' }] });
  }) as typeof fetch;

  const result = await apiClient.get<{ success: boolean; data: { id: string }[] }>(
    'trips',
    { params: { page: 2 } },
  );

  assert.equal(capturedUrl, '/api/v1/trips?page=2');
  assert.equal(capturedInit?.credentials, 'include');
  assert.equal(capturedInit?.method, 'GET');
  const headers = new Headers(capturedInit?.headers);
  assert.equal(headers.get('X-Region-Code'), 'IN');
  assert.equal(headers.has('Authorization'), false);
  assert.equal(headers.has('Idempotency-Key'), false);
  assert.deepEqual(result.data, [{ id: 'trip-1' }]);
});

test('mutations serialize JSON and forward idempotency without exposing bearer tokens', async () => {
  installBrowserLocation();
  let capturedInit: RequestInit | undefined;
  globalThis.fetch = (async (_input, init) => {
    capturedInit = init;
    return Response.json({ success: true, data: { id: 'trip-1' } });
  }) as typeof fetch;

  await apiClient.post('/trips', { name: 'Coast trip' }, { idempotencyKey: 'request-1' });

  const headers = new Headers(capturedInit?.headers);
  assert.equal(headers.get('Content-Type'), 'application/json');
  assert.equal(headers.get('Idempotency-Key'), 'request-1');
  assert.equal(headers.has('Authorization'), false);
  assert.equal(capturedInit?.credentials, 'include');
  assert.equal(capturedInit?.body, JSON.stringify({ name: 'Coast trip' }));
});

test('absolute upstream URLs are rejected before fetch', async () => {
  installBrowserLocation();
  let requested = false;
  globalThis.fetch = (async () => {
    requested = true;
    return Response.json({});
  }) as typeof fetch;

  await assert.rejects(
    apiClient.get('https://api.wakeru.test/trips'),
    /same-origin BFF path/,
  );
  assert.equal(requested, false);
});

test('API failures normalize status, code, message, and details', async () => {
  installBrowserLocation();
  globalThis.fetch = (async () => Response.json({
    success: false,
    error: {
      code: 'TRIP_FORBIDDEN',
      message: 'Trip access denied',
      details: { tripId: 'trip-1' },
    },
  }, { status: 403 })) as typeof fetch;

  await assert.rejects(apiClient.get('/trips/trip-1'), (error: unknown) => {
    assert.ok(error instanceof APIError);
    assert.equal(error.status, 403);
    assert.equal(error.code, 'TRIP_FORBIDDEN');
    assert.equal(error.message, 'Trip access denied');
    assert.deepEqual(error.details, { tripId: 'trip-1' });
    return true;
  });
});
