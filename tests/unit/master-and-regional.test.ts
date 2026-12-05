import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');
const SRC_DIR = path.join(ROOT_DIR, 'src');

function loadTsWithAliases<T = Record<string, unknown>>(
  filePath: string,
  mocks: Record<string, unknown> = {},
): T {
  const localRequire = createRequire(filePath);
  const cache = new Map<string, unknown>(Object.entries(mocks));

  function resolveTarget(specifier: string, fromDir: string): string | null {
    const base = specifier.startsWith('@/')
      ? path.join(SRC_DIR, specifier.slice(2))
      : specifier.startsWith('./') || specifier.startsWith('../')
        ? path.resolve(fromDir, specifier)
        : null;
    if (!base) return null;

    const candidates = [
      base,
      `${base}.ts`,
      `${base}.tsx`,
      `${base}.js`,
      path.join(base, 'index.ts'),
      path.join(base, 'index.tsx'),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return candidate;
      }
    }
    return null;
  }

  function compileAndRun(absPath: string): unknown {
    if (cache.has(absPath)) {
      return cache.get(absPath);
    }
    const source = fs.readFileSync(absPath, 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.React,
        esModuleInterop: true,
      },
      fileName: absPath,
    });

    const mod: { exports: Record<string, unknown> } = { exports: {} };
    cache.set(absPath, mod.exports);

    const customRequire = (specifier: string) => {
      if (cache.has(specifier)) {
        return cache.get(specifier);
      }
      const resolved = resolveTarget(specifier, path.dirname(absPath));
      if (resolved) {
        return compileAndRun(resolved);
      }
      return localRequire(specifier);
    };

    const fn = new Function(
      'exports',
      'require',
      'module',
      '__filename',
      '__dirname',
      outputText,
    );
    fn(mod.exports, customRequire, mod, absPath, path.dirname(absPath));
    cache.set(absPath, mod.exports);
    return mod.exports;
  }

  return compileAndRun(filePath) as T;
}

test('RFC-4180 CSV parser handles quoted cells, escaped quotes, and CRLF', () => {
  const { parseCsvText, escapeCsvCell } = loadTsWithAliases<{
    parseCsvText: (input: string) => {
      headers: string[];
      rows: Array<Record<string, string>>;
    };
    escapeCsvCell: (val: string | number | boolean | null | undefined) => string;
  }>(path.join(SRC_DIR, 'lib/exportUtils.ts'));

  assert.equal(escapeCsvCell('Goa, "North"'), '"Goa, ""North"""');

  const csv = [
    'slug,name,description,sortOrder,isActive',
    '"wifi_pro","High-Speed Wi-Fi","Fiber, ""1Gbps"" tier",10,true',
    'pool_heated,"Heated Pool","Rooftop lap pool",20,false',
  ].join('\r\n');

  const parsed = parseCsvText(csv);
  assert.deepEqual(parsed.headers, [
    'slug',
    'name',
    'description',
    'sortOrder',
    'isActive',
  ]);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0].description, 'Fiber, "1Gbps" tier');
  assert.equal(parsed.rows[1].slug, 'pool_heated');
  assert.equal(parsed.rows[1].isActive, 'false');
});

test('Phone normalization splits and reconstructs E.164 numbers by region', () => {
  const phoneMod = loadTsWithAliases<{
    splitPhoneNumber: (
      raw: string,
      defaultIso?: string,
    ) => { iso2: string; nationalDigits: string };
    formatE164Phone: (iso2: string, nationalDigits: string) => string;
    getDefaultCountryIsoForRegion: (region?: string) => string;
  }>(path.join(SRC_DIR, 'lib/phone.ts'));

  assert.equal(phoneMod.getDefaultCountryIsoForRegion('US'), 'US');
  assert.equal(phoneMod.getDefaultCountryIsoForRegion('SEA'), 'SG');

  const splitIn = phoneMod.splitPhoneNumber('+919876543210', 'IN');
  assert.equal(splitIn.iso2, 'IN');
  assert.equal(splitIn.nationalDigits, '9876543210');

  const formattedUs = phoneMod.formatE164Phone('US', '4155552671');
  assert.equal(formattedUs, '+14155552671');
});

test('Master admin Zod form schemas validate slugs and tiers strictly', () => {
  const cfg = loadTsWithAliases<{
    masterCategoryFormSchema: {
      safeParse: (v: unknown) => { success: boolean };
    };
    masterItemFormSchema: {
      safeParse: (v: unknown) => { success: boolean };
    };
    cancellationPolicyFormSchema: {
      safeParse: (v: unknown) => { success: boolean };
    };
  }>(path.join(SRC_DIR, 'features/admin/master/masterEntities.config.ts'), {
    '@/hooks/queryKeys': { queryKeys: { masterAdmin: { all: ['masterAdmin'] }, regions: { all: ['regions'] } } },
  });

  assert.equal(
    cfg.masterCategoryFormSchema.safeParse({
      slug: 'bad slug!',
      name: 'Amenities',
    }).success,
    false,
  );
  assert.equal(
    cfg.masterCategoryFormSchema.safeParse({
      slug: 'amenities',
      name: 'Amenities',
      sortOrder: 1,
      isActive: true,
    }).success,
    true,
  );

  assert.equal(
    cfg.cancellationPolicyFormSchema.safeParse({
      policyKey: 'flexible_24h',
      displayName: 'Flexible 24h',
      hostCancelPenaltyScore: 10,
      isActive: true,
      tiersJson: [{ minHoursBeforeStart: 24, refundPct: 100 }],
    }).success,
    true,
  );
  assert.equal(
    cfg.cancellationPolicyFormSchema.safeParse({
      policyKey: 'invalid_pct',
      displayName: 'Bad Tier',
      hostCancelPenaltyScore: 10,
      isActive: true,
      tiersJson: [{ minHoursBeforeStart: 24, refundPct: 150 }],
    }).success,
    false,
  );
});

test('Region store rehydrate stays deterministic on SSR and client sync', () => {
  const regionMod = loadTsWithAliases<{
    useRegionStore: {
      getState: () => {
        regionCode: string;
        currency: string;
        language: string;
        setRegionCode: (code: 'IN' | 'US' | 'EU' | 'SEA') => void;
        syncFromPreferences: (prefs: {
          currency?: string;
          language?: string;
          regionCode?: string;
        }) => void;
      };
    };
    getRegionMeta: (code: 'IN' | 'US' | 'EU' | 'SEA') => { currency: string };
  }>(path.join(SRC_DIR, 'stores/region.store.ts'));

  assert.equal(regionMod.getRegionMeta('EU').currency, 'EUR');
  regionMod.useRegionStore.getState().setRegionCode('US');
  assert.equal(regionMod.useRegionStore.getState().currency, 'USD');

  regionMod.useRegionStore.getState().syncFromPreferences({
    regionCode: 'EU',
    currency: 'EUR',
    language: 'fr',
  });
  assert.equal(regionMod.useRegionStore.getState().regionCode, 'EU');
  assert.equal(regionMod.useRegionStore.getState().language, 'fr');
});
