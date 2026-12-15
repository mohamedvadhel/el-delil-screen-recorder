// Vérifie les budgets de taille du build (JavaScript et CSS compressés en gzip).
//
// Budgets (docs/PLAN.md §1) :
// - JavaScript chargé au démarrage, hors KaTeX : 125 Ko (120 Ko jusqu'aux figures de géométrie, ~5 Ko :
//   une figure s'affiche dès l'ouverture d'un cours, comme une courbe) ;
// - KaTeX (fichier à part, version épinglée) : 80 Ko, pour détecter l'ajout involontaire d'un module ;
// - JavaScript chargé à la demande (import()) : 130 Ko par fichier (une fonction : éditeur,
//   enregistrement…) et 320 Ko au total (rien de tout cela n'est téléchargé au démarrage ;
//   220 Ko jusqu'au montage vidéo, qui ajoute la lecture des MP4/WebM de Mediabunny, ~50 Ko ;
//   270 Ko jusqu'aux figures de géométrie, dont l'analyse sert aussi à l'éditeur ; 275 Ko jusqu'aux
//   instruments de géométrie, ~5 Ko chargés à la première ouverture du panneau ; 280 Ko jusqu'aux
//   courbes de physique : le rendu des figures devient un fichier à part et l'analyse des cours,
//   copiée dans le worker d'analyse, grandit avec chaque nouveau bloc ; 320 Ko pour les blocs de sciences :
//   circuit, mécanique, puis chimie, génétique, ondes et schémas, 3 à 6 Ko chacun, chargés seulement par un
//   cours qui les contient, plus leur moteur de scène commun ; 360 Ko à partir des ondes et de l'optique,
//   pour la fin du plan de sciences : schémas de SVT (~10 Ko), moteur 3D WebGL maison (~12 Ko) et blocs de
//   prépa (~10 Ko), chacun chargé seulement par le cours qui l'utilise, rien au démarrage) ;
// - CSS : 30 Ko.
// « Au démarrage » = les fichiers cités par dist/index.html (script et modulepreload).
// Le code de l'application de bureau (Tauri) ne doit pas se retrouver dans le paquet web.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const KO = 1024;
const BUDGETS = { app: 125 * KO, katex: 80 * KO, lazy: 360 * KO, css: 30 * KO };
const LAZY_FILE = 130 * KO;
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
let lazyOk = true;
const totals = { app: 0, katex: 0, lazy: 0, css: 0 };
for (const f of files) {
  const p = join(dir, f);
  if (!statSync(p).isFile()) continue;
  let kind = null;
  if (f.endsWith('.css')) kind = 'css';
  else if (f.endsWith('.js')) kind = f.startsWith('katex-') ? 'katex' : startup.has(f) ? 'app' : 'lazy';
  if (!kind) continue;
  const bytes = readFileSync(p);
  if (kind !== 'css' && bytes.includes('__TAURI_INTERNALS__')) {
    console.log(`✗ ${f} : code de l'application de bureau dans le paquet web`);
    lazyOk = false;
  }
  const gz = gzipSync(bytes, { level: 9 }).length;
  totals[kind] += gz;
  if (kind === 'lazy' && gz > LAZY_FILE) {
    console.log(`✗ ${f} : ${(gz / KO).toFixed(1)} Ko / budget ${LAZY_FILE / KO} Ko par fichier chargé à la demande`);
    lazyOk = false;
  }
  console.log(`${f.padEnd(40)} ${(gz / KO).toFixed(1).padStart(7)} Ko gzip  ${NAMES[kind]}`);
}
let ok = lazyOk;
for (const [k, max] of Object.entries(BUDGETS)) {
  const v = totals[k];
  const pass = v <= max;
  ok &&= pass;
  console.log(`${pass ? '✓' : '✗'} ${NAMES[k]} : ${(v / KO).toFixed(1)} Ko / budget ${(max / KO).toFixed(0)} Ko`);
}
process.exit(ok ? 0 : 1);
