// Vérifie les budgets de taille du build (JavaScript et CSS compressés en gzip).
//
// Budgets (docs/PLAN.md §1) :
// - JavaScript chargé au démarrage, hors KaTeX : 120 Ko ;
// - KaTeX (fichier à part, version épinglée) : 80 Ko, pour détecter l'ajout involontaire d'un module ;
// - JavaScript chargé à la demande (import()) : 150 Ko au total ;
// - CSS : 30 Ko.
// « Au démarrage » = les fichiers cités par dist/index.html (script et modulepreload).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const KO = 1024;
const BUDGETS = { app: 120 * KO, katex: 80 * KO, lazy: 150 * KO, css: 30 * KO };
const NAMES = {
  app: 'JS au démarrage (hors KaTeX)',
  katex: 'JS KaTeX',
  lazy: 'JS chargé à la demande',
  css: 'CSS'
};
const dir = 'dist/assets';
let files;
let html;
try {
  files = readdirSync(dir);
  html = readFileSync('dist/index.html', 'utf8');
} catch {
  console.error('dist/ introuvable : lance « npm run build » avant.');
  process.exit(1);
}
const startup = new Set([...html.matchAll(/(?:src|href)="\/assets\/([^"]+\.js)"/g)].map((m) => m[1]));
const totals = { app: 0, katex: 0, lazy: 0, css: 0 };
for (const f of files) {
  const p = join(dir, f);
  if (!statSync(p).isFile()) continue;
  let kind = null;
  if (f.endsWith('.css')) kind = 'css';
  else if (f.endsWith('.js')) kind = f.startsWith('katex-') ? 'katex' : startup.has(f) ? 'app' : 'lazy';
  if (!kind) continue;
  const gz = gzipSync(readFileSync(p), { level: 9 }).length;
  totals[kind] += gz;
  console.log(`${f.padEnd(40)} ${(gz / KO).toFixed(1).padStart(7)} Ko gzip  ${NAMES[kind]}`);
}
let ok = true;
for (const [k, max] of Object.entries(BUDGETS)) {
  const v = totals[k];
  const pass = v <= max;
  ok &&= pass;
  console.log(`${pass ? '✓' : '✗'} ${NAMES[k]} : ${(v / KO).toFixed(1)} Ko / budget ${(max / KO).toFixed(0)} Ko`);
}
process.exit(ok ? 0 : 1);
