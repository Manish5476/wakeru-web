import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import ts from 'typescript';

const nodeRequire = createRequire(import.meta.url);
process.env.AUTH_SECRET = 'unit-test-only-bff-signing-secret-not-for-production';

function loadTsModule<T>(relPathFromRoot: string): T {
  const absPath = path.resolve(process.cwd(), relPathFromRoot);
  const source = fs.readFileSync(absPath, 'utf-8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: absPath,
  });

  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const localRequire = (specifier: string) => {
    if (specifier.startsWith('.')) {
      const candidate = path.resolve(path.dirname(absPath), `${specifier}.ts`);
      if (fs.existsSync(candidate)) {
        return loadTsModule<Record<string, unknown>>(path.relative(process.cwd(), candidate));
      }
    }
    if (specifier.startsWith('@/')) {
      const candidate = path.resolve(process.cwd(), 'src', `${specifier.slice(2)}.ts`);
      if (fs.existsSync(candidate)) {
        return loadTsModule<Record<string, unknown>>(path.relative(process.cwd(), candidate));
      }
    }
    return nodeRequire(specifier);
  };

  const wrapper = new vm.Script(
    `(function(exports, require, module, __filename, __dirname) { ${transpiled.outputText} })`,
  );
  const fn = wrapper.runInThisContext();
  fn(mod.exports, localRequire, mod, absPath, path.dirname(absPath));
  return mod.exports as T;
}

const catalog = loadTsModule<{
  MASTER_PRICE_UNITS: Array<{ slug: string; name: string }>;
  getPriceUnitsForServiceType: (
    serviceType?: string,
    businessCategory?: string,
  ) => Array<{ slug: string; name: string }>;
  resolveServiceBlueprintSlug: (serviceType?: string, businessCategory?: string) => string;
  buildCreateServicePayload: (input: {
    serviceName: string;
    serviceType: string;
    basePriceMinor: number;
    currency?: string;
    priceUnit: string;
    description?: string;
    maxCapacity?: number;
    imageUrl?: string;
    facilities?: string[];
    blueprintAttributes?: Record<string, unknown>;
  }) => Record<string, unknown>;
  extractServiceDisplayFields: (service: {
    imageUrl?: string;
    images?: Array<{ url?: string }>;
    facilities?: string[];
    attributes?: Record<string, unknown>;
  }) => { imageUrl?: string; facilities: string[] };
}>('src/constants/serviceCatalog.ts');

const errorLib = loadTsModule<{
  normalizeApiError: (err: unknown) => {
    code: string;
    message: string;
    field?: string;
    fieldErrors?: Record<string, string>;
  };
}>('src/lib/error.ts');

const bffClient = loadTsModule<{
  isVendorScopedPath: (apiPath: string, method?: string) => boolean;
  isPublicVendorAuthPath: (apiPath: string) => boolean;
  proxyToWakeru: (req: Request) => Promise<Response>;
}>('src/server/wakeruApiClient.ts');

test('F-01 & F-04 & F-08: serviceCatalog units exclude invalid strings and map images + attributes.facilities cleanly', () => {
  const invalidUnits = new Set(['cover charge', 'per portion', 'per 24 hours']);
  for (const svcType of ['room', 'table', 'menu_item', 'rental_unit', 'activity', 'tour', 'package', 'other']) {
    const units = catalog.getPriceUnitsForServiceType(svcType);
    assert.ok(units.length > 0, `expected units for ${svcType}`);
    for (const u of units) {
      assert.equal(invalidUnits.has(u.name), false, `unexpected legacy unit "${u.name}"`);
    }
  }

  const payload = catalog.buildCreateServicePayload({
    serviceName: 'Deluxe Ocean Suite',
    serviceType: 'room',
    basePriceMinor: 450000,
    priceUnit: 'per night',
    maxCapacity: 3,
    imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427',
    facilities: ['Free High-Speed Wi-Fi', 'Air Conditioning'],
    blueprintAttributes: { checkInTime: '14:00' },
  });

  assert.equal('imageUrl' in payload, false);
  assert.equal('facilities' in payload, false);
  assert.deepEqual(payload.images, [
    { url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427' },
  ]);
  assert.deepEqual(payload.attributes, {
    checkInTime: '14:00',
    facilities: ['Free High-Speed Wi-Fi', 'Air Conditioning'],
  });

  const extracted = catalog.extractServiceDisplayFields({
    images: payload.images as Array<{ url: string }>,
    attributes: payload.attributes as Record<string, unknown>,
  });
  assert.equal(extracted.imageUrl, 'https://images.unsplash.com/photo-1590490360182-c33d57733427');
  assert.deepEqual(extracted.facilities, ['Free High-Speed Wi-Fi', 'Air Conditioning']);

  assert.equal(catalog.resolveServiceBlueprintSlug('table', 'restaurant'), 'restaurant');
  assert.equal(catalog.resolveServiceBlueprintSlug('room', 'homestay'), 'homestay');
});

test('F-07: BFF routes vendorToken for /services/* mutations, /manage, /master/vendor/* and sets cookie on /vendor/register', async () => {
  assert.equal(bffClient.isVendorScopedPath('/services/businesses/biz_1', 'POST'), true);
  assert.equal(bffClient.isVendorScopedPath('/services/svc_1', 'PUT'), true);
  assert.equal(bffClient.isVendorScopedPath('/services/svc_1', 'DELETE'), true);
  assert.equal(bffClient.isVendorScopedPath('/services/businesses/biz_1/manage', 'GET'), true);
  assert.equal(bffClient.isVendorScopedPath('/master/vendor/businesses/biz_1/master-items', 'PUT'), true);
  assert.equal(bffClient.isVendorScopedPath('/services/businesses/biz_1', 'GET'), false);
  assert.equal(bffClient.isPublicVendorAuthPath('/vendor/register'), true);

  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    Response.json(
      {
        success: true,
        data: {
          vendor: { id: 'ven_1', email: 'shop@wakeru.test' },
          token: 'vendor-jwt-secret-123',
        },
      },
      { status: 201 },
    )) as typeof fetch;

  try {
    const req = new Request('https://wakeru.test/api/v1/vendor/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'shop@wakeru.test', password: 'Password123' }),
    });
    const res = await bffClient.proxyToWakeru(req);
    assert.equal(res.status, 201);
    const cookieHeader = res.headers.get('set-cookie') || '';
    assert.ok(cookieHeader.includes('wakeru_vendor_token=vendor-jwt-secret-123'));
    const body = (await res.json()) as { data?: { token?: string; hasVendorAccount?: boolean } };
    assert.equal(body.data?.token, undefined);
    assert.equal(body.data?.hasVendorAccount, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('F-02 / F-14: normalizeApiError unpacks Zod field-level details from Invalid input responses (400 & 422)', () => {
  const err422 = errorLib.normalizeApiError({
    status: 422,
    code: 'VALIDATION_ERROR',
    message: 'Invalid input',
    details: [
      { field: 'phone', message: 'phone is Mobile / phone number is required' },
      { field: 'email', message: 'email is A valid email address is required' },
    ],
  });

  assert.equal(err422.field, 'phone');
  assert.deepEqual(err422.fieldErrors, {
    phone: 'phone is Mobile / phone number is required',
    email: 'email is A valid email address is required',
  });
  assert.ok(err422.message.includes('Mobile / phone number is required'));

  const err422Custom = errorLib.normalizeApiError({
    status: 422,
    code: 'VALIDATION_ERROR',
    message: 'Validation failed',
    details: [{ field: 'priceUnit', message: 'priceUnit is Select a standardized billing unit' }],
  });
  assert.ok(err422Custom.message.includes('Select a standardized billing unit'));
});
