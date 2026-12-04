import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const path = resolve(root, '.env.example');
const source = readFileSync(path, 'utf8');
const invalidNames = [];

for (const [index, line] of source.split(/\r?\n/).entries()) {
  const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
  if (!match) continue;

  const [, name, value] = match;
  if (!/^<[A-Z][A-Z0-9_]*>$/.test(value)) {
    invalidNames.push(`${name} (line ${index + 1})`);
  }
}

if (invalidNames.length > 0) {
  console.error(
    `.env.example values must be uppercase variable-name placeholders: ${invalidNames.join(', ')}`,
  );
  process.exitCode = 1;
} else {
  console.log('.env.example contains placeholders only.');
}
