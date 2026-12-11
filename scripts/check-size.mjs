// Vérifie le budget de taille du build (JavaScript et CSS compressés en gzip).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGETS = { js: 120 * 1024, css: 30 * 1024 };
const dir = 'dist/assets';
const totals = { js: 0, css: 0 };
let files;
try {
  files = readdirSync(dir);
} catch {
  console.error('dist/assets introuvable : lance « npm run build » avant.');
  process.exit(1);
}
for (const f of files) {
  const ext = f.endsWith('.js') ? 'js' : f.endsWith('.css') ? 'css' : null;
  if (!ext) continue;
  const p = join(dir, f);
  if (!statSync(p).isFile()) continue;
  const gz = gzipSync(readFileSync(p), { level: 9 }).length;
  totals[ext] += gz;
  console.log(`${f.padEnd(40)} ${(gz / 1024).toFixed(1).padStart(7)} Ko gzip`);
}
let ok = true;
for (const [k, max] of Object.entries(BUDGETS)) {
  const v = totals[k];
  const pass = v <= max;
  ok &&= pass;
  console.log(
    `${pass ? '✓' : '✗'} ${k.toUpperCase()} total : ${(v / 1024).toFixed(1)} Ko / budget ${(max / 1024).toFixed(0)} Ko`
  );
}
process.exit(ok ? 0 : 1);
