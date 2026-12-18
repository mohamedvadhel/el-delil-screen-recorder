// Vérifie les budgets de taille du build (JavaScript et CSS compressés en gzip).
//
// Budgets (docs/PLAN.md §1) :
// - JavaScript chargé au démarrage, hors KaTeX : 125 Ko (120 Ko jusqu'aux figures de géométrie, ~5 Ko :
//   une figure s'affiche dès l'ouverture d'un cours, comme une courbe) ;
// - KaTeX (fichier à part, version épinglée) : 80 Ko, pour détecter l'ajout involontaire d'un module ;
// - JavaScript chargé à la demande (import()) : 130 Ko par fichier (une fonction : éditeur,
//   enregistrement…) et 415 Ko au total (rien de tout cela n'est téléchargé au démarrage ;
//   220 Ko jusqu'au montage vidéo, qui ajoute la lecture des MP4/WebM de Mediabunny, ~50 Ko ;
//   270 Ko jusqu'aux figures de géométrie, dont l'analyse sert aussi à l'éditeur ; 275 Ko jusqu'aux
//   instruments de géométrie, ~5 Ko chargés à la première ouverture du panneau ; 280 Ko jusqu'aux
//   courbes de physique : le rendu des figures devient un fichier à part et l'analyse des cours,
//   copiée dans le worker d'analyse, grandit avec chaque nouveau bloc ; 320 Ko pour les blocs de sciences :
//   circuit, mécanique, puis chimie, génétique, ondes et schémas, 3 à 6 Ko chacun, chargés seulement par un
//   cours qui les contient, plus leur moteur de scène commun. Les sept simulations de maths,
//   leurs axes signés et le tracé discret ajoutent environ 3 Ko gzip à la demande. Les cinq modèles
//   de SVT et le tracé en paliers ajoutent environ 2 Ko gzip. La bibliothèque interactive de
//   simulations avec recherche, aperçu et import JSON ajoute environ 4 Ko gzip à la demande. Le modèle libre,
//   son interpréteur de formules, sa validation et son éditeur ajoutent environ 4 Ko gzip. Les trois
//   modèles 3D et les commandes de caméra portent le total mesuré à 335 Ko gzip. Les quatre
//   constructions de géométrie et les raccourcis de position ajoutent 1,8 Ko gzip. La construction 3D
//   par formules, ses contrôles et son exemple ajoutent environ 2 Ko gzip à la demande.
//   Les calculs géométriques et le dessin des sections ajoutent 1,7 Ko gzip.
//   L’atelier visuel et ses commandes de manipulation ajoutent environ 7 Ko gzip à la demande.
//   La sélection et la restitution des huit mesures portent ce total à environ 349,8 Ko gzip.
//   Les cinq expériences de 7e et leurs commandes ajoutent environ 1,5 Ko gzip à la demande.
//   Les six modèles de physique et le masquage de la courbe de force ajoutent environ 2,3 Ko gzip.
//   Les cinq cas classiques de dynamique (Atwood, angle de glissement, demi-sphère, deux masses
//   et ressort, travail) ajoutent environ 3,6 Ko gzip : budget porté à 360 Ko.
//   Les cinq cas classiques d'électromagnétisme (force de Lorentz, rayons dans un champ, cyclotron,
//   solénoïde, loi de Lenz) ajoutent environ 4,9 Ko gzip : budget porté à 366 Ko.
//   Réfraction, lentille convergente et satellite de Kepler ajoutent environ 2,4 Ko gzip : budget
//   porté à 368 Ko. Osmose, photosynthèse et dosage d'un acide faible ajoutent environ 2,9 Ko gzip :
//   budget porté à 371 Ko. Sept situations de mathématiques (Thalès, Pythagore, Al-Kashi, angle inscrit,
//   cercle trigonométrique, planche de Galton, Monte-Carlo) ajoutent environ 4,3 Ko gzip : budget porté
//   à 375 Ko. De son côté, main a porté ce budget de 320 à 360 Ko pour ses propres blocs : ondes et
//   optique, schémas de SVT (~10 Ko), moteur 3D WebGL maison (~12 Ko) et blocs de prépa (~10 Ko),
//   chacun chargé seulement par le cours qui l'utilise. La réunion des deux branches mesure
//   412,3 Ko gzip : budget porté à 415 Ko).
// - Compagnon : 12 Ko distincts pour le client tablette, l’appairage et WebRTC,
//   dont 3 Ko pour le cadrage tactile, le pincement, les outils et le retour du PC.
//   chargés uniquement à l’ouverture de cette fonction. Les budgets de Studio restent inchangés.
// - CSS : 30 Ko.
// « Au démarrage » = les fichiers cités par dist/index.html (script et modulepreload).
// Le code de l'application de bureau (Tauri) ne doit pas se retrouver dans le paquet web.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const KO = 1024;
const BUDGETS = { app: 125 * KO, katex: 80 * KO, lazy: 415 * KO, companion: 12 * KO, css: 30 * KO };
const LAZY_FILE = 130 * KO;
const NAMES = {
  app: 'JS au démarrage (hors KaTeX)',
  katex: 'JS KaTeX',
  lazy: 'JS chargé à la demande',
  companion: 'JS Compagnon à la demande',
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
const totals = { app: 0, katex: 0, lazy: 0, companion: 0, css: 0 };
for (const f of files) {
  const p = join(dir, f);
  if (!statSync(p).isFile()) continue;
  let kind = null;
  if (f.endsWith('.css')) kind = 'css';
  else if (f.endsWith('.js'))
    kind = f.startsWith('katex-')
      ? 'katex'
      : startup.has(f)
        ? 'app'
        : /^(Pair|Tablet|protocol)-/.test(f)
          ? 'companion'
          : 'lazy';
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
