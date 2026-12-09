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

function loadUseFinanceWithMocks() {
  const filePath = path.join(SRC_DIR, 'hooks/useFinance.ts');
  const source = fs.readFileSync(filePath, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: filePath,
  });

  const localRequire = createRequire(filePath);
  const noop = () => ({});
  const mocks: Record<string, unknown> = {
    '@tanstack/react-query': {
      useInfiniteQuery: noop,
      useMutation: noop,
      useQuery: noop,
      useQueryClient: noop,
    },
    '@/api/finance': { financeApi: {} },
    '@/api/client': { APIError: class APIError extends Error {} },
    '@/hooks/queryKeys': {
      queryKeys: { finance: { all: ['finance'] } },
    },
  };

  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const customRequire = (specifier: string) => {
    if (specifier in mocks) return mocks[specifier];
    return localRequire(specifier);
  };

  const fn = new Function('exports', 'require', 'module', outputText);
  fn(mod.exports, customRequire, mod);
  return mod.exports as {
    unwrapTransactionPayload: (payload: unknown) => Record<string, unknown> | null;
  };
}

test('unwrapTransactionPayload handles direct and wrapped transaction API payloads', () => {
  const { unwrapTransactionPayload } = loadUseFinanceWithMocks();

  const direct = {
    _id: '69c993c4602e1ef6eb07a32f',
    title: 'Coffee',
    amount: 250,
    type: 'expense',
  };
  assert.deepEqual(unwrapTransactionPayload(direct), direct);

  const wrapped = { transaction: direct };
  assert.deepEqual(unwrapTransactionPayload(wrapped), direct);

  assert.equal(unwrapTransactionPayload(null), null);
  assert.equal(unwrapTransactionPayload(undefined), null);
  assert.equal(unwrapTransactionPayload({}), null);
});
