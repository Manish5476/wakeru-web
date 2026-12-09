import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import ts from 'typescript';

const nodeRequire = createRequire(import.meta.url);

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

const adminModule = loadTsModule<{
  localAdminApi: {
    suspendVendor: (id: string, reason?: string) => Promise<unknown>;
    reinstateVendor: (id: string, reason?: string) => Promise<unknown>;
  };
}>('src/api/admin.ts');

test('F-10: localAdminApi suspendVendor and reinstateVendor transmit auditable action + reason to BFF', async () => {
  const originalFetch = globalThis.fetch;
  const calls: Array<{ url: string; method?: string; body: unknown }> = [];

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ url, method: init?.method, body });
    return Response.json(
      {
        success: true,
        data: url.includes('/reinstate')
          ? { restoredBusinessesCount: 2 }
          : { cascadedBusinessesCount: 2, activeReservationsCount: 1 },
      },
      { status: 200 },
    );
  }) as typeof fetch;

  try {
    await adminModule.localAdminApi.suspendVendor('ven-99', 'Expired trade docs');
    await adminModule.localAdminApi.reinstateVendor('ven-99', 'Renewed trade docs uploaded');

    assert.equal(calls.length, 2);
    assert.ok(calls[0].url.endsWith('/api/v1/admin/vendors/ven-99/suspend'));
    assert.equal(calls[0].method, 'PATCH');
    assert.deepEqual(calls[0].body, {
      action: 'suspend',
      reason: 'Expired trade docs',
    });

    assert.ok(calls[1].url.endsWith('/api/v1/admin/vendors/ven-99/reinstate'));
    assert.equal(calls[1].method, 'PATCH');
    assert.deepEqual(calls[1].body, {
      action: 'reinstate',
      reason: 'Renewed trade docs uploaded',
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
