import { geometry3d } from '../core/geometry3d';
import { customSource } from '../core/custom';
import { MODELS, type Animation } from '../core/anim';
import { maths } from '../core/maths';
import { svt } from '../core/svt';
import { chemistry } from '../core/chemistry';
import { acids, biology } from '../core/biochem';
import { classics } from '../core/classics';

export const subjects = ['Physique', 'Mathématiques', 'Chimie', 'SVT'];
const keywords: Record<string, string> = {
  laplace: 'champ magnétique courant conducteur électromagnétisme',
  rails: 'force barre mobile magnétique courant générateur',
  forcee: 'oscillations forcées ressort régime permanent',
  resonance: 'oscillations fréquence ressort amortissement',
  rlc: 'électricité bobine condensateur impédance fréquence',
  interferences: 'superposition ondes déphasage constructive destructive',
  complexe: 'affixe module argument produit rotation 7e',
  asymptotes: 'hyperbole limites fonction inverse 7e',
  ellipse: 'coniques foyers cercle 7e',
  uniforme: 'probabilités densité aire 7e',
  echantillon: 'statistiques échantillonnage bernoulli 7e',
  cube: 'géométrie espace plan section hexagone triangle',
  sphere: 'géométrie espace section cercle rayon',
  droiteplan: 'géométrie espace intersection projection distance parallèle',
  vecteurs: 'géométrie espace angle orthogonalité projection',
  pyramide: 'géométrie espace volume section carré',
  methane: 'chimie molécule tetraedre carbone hydrogène CH4',
  helice: 'physique hélice champ magnétique électron trajectoire',
  svt: 'sciences naturelles vie terre biologie',
  mitose: 'division cellule chromosome',
  meiose: 'division chromosome génétique',
  croisement: 'génétique hérédité punnett',
  axone: 'nerf neurone message nerveux',
  coeur: 'cœur cardiaque sang aorte oreillette valves',
  tangente: 'fonction pente polynôme',
  integrale: 'aire fonction primitive',
  binomiale: 'probabilités',
  thales: 'parallèles proportionnalité triangle agrandissement réduction',
  pythagore: 'triangle rectangle hypoténuse carré démonstration',
  alkashi: 'triangle quelconque cosinus loi des cosinus pythagore',
  inscrit: 'cercle angle au centre arc corde',
  trigo: 'cosinus sinus tangente radian angle cercle unité',
  galton: 'loi binomiale loi normale gauss hasard aléatoire',
  montecarlo: 'pi simulation hasard fréquence aléatoire',
  parabole: 'trajectoire sommet projectile',
  levier: 'moment force',
  rc: 'circuit électrique',
  serie: 'circuit électrique',
  derivation: 'circuit électrique parallèle',
  dosage: 'acide base ph titrage burette bécher',
  dilution: 'solution concentration',
  cinetique: 'réaction vitesse',
  atome: 'électron',
  mru: 'cinématique',
  mruv: 'cinématique accélération',
  mcu: 'cinématique',
  plan: 'mécanique frottement',
  poulie: 'mécanique frottement',
  planressort: 'mécanique frottement',
  lorentz: 'électromagnétisme force de Lorentz charge vitesse champ magnétique main droite',
  rayons: 'électromagnétisme électrons champ magnétique rayon mouvement circulaire uniforme période',
  cyclotron: 'électromagnétisme cyclotron proton accélérateur dees fréquence énergie',
  solenoide: 'électromagnétisme solénoïde bobine champ magnétique lignes de champ spires courant',
  lenz: 'électromagnétisme induction loi de Lenz aimant bobine flux force électromotrice courant induit',
  refraction: 'optique réfraction réflexion totale Snell-Descartes indice angle limite lumière',
  lentille: 'optique lentille convergente image foyer conjugaison grandissement rayons',
  kepler: 'astronomie satellite orbite ellipse lois de Kepler gravitation Terre période',
  osmose: 'osmose plasmolyse turgescence cellule végétale vacuole eau concentration pression',
  photosynthese: 'photosynthèse lumière dioxygène chlorophylle élodée point de compensation respiration',
  dosagefaible: 'dosage titrage acide faible base forte soude pKa demi-équivalence indicateur',
  atwood: 'mécanique poulie fil tension deux masses dynamique',
  glissement: 'mécanique frottement statique angle limite plan incliné adhérence',
  demisphere: 'mécanique demi-cercle sphère réaction décollage énergie',
  deuxmasses: 'mécanique ressort oscillations centre d’inertie quantité de mouvement',
  travail: 'mécanique énergie cinétique théorème frottement puissance'
};
const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('œ', 'oe');
export const catalog = Object.values(MODELS)
  .map((model) => {
    const id = model.id;
    const subject =
      id === 'pyramide' || Object.hasOwn(geometry3d, id) || Object.hasOwn(maths, id) || Object.hasOwn(classics, id)
        ? 'Mathématiques'
        : Object.hasOwn(svt, id) || Object.hasOwn(biology, id)
          ? 'SVT'
          : id === 'methane' || Object.hasOwn(chemistry, id) || Object.hasOwn(acids, id)
            ? 'Chimie'
            : 'Physique';
    const words = normalize(
      [model.title, id, subject, keywords[id], subject === 'SVT' ? keywords['svt'] : ''].join(' ')
    );
    return { model, subject, words };
  })
  .sort((a, b) => a.model.title.localeCompare(b.model.title, 'fr'));
export function search(query: string, subject: string) {
  const terms = normalize(query.trim()).split(/\s+/);
  return catalog.filter((item) => (!subject || item.subject === subject) && terms.every((t) => item.words.includes(t)));
}

// Une nouvelle étape indépendante évite de couper une formule, une note ou un bloc scientifique.
export function stepEnd(doc: string, head: number) {
  let start: number | undefined;
  for (const match of doc.matchAll(/^:::.*$/gm)) {
    const end = match.index + match[0].length;
    if (/^:::\s*$/.test(match[0])) {
      if (start !== undefined && head >= start && head <= end) return end;
      start = undefined;
    } else start = match.index;
  }
  return doc.length;
}

export function stepSource({ model, params, courbe }: Animation) {
  if (model.definition)
    return ['::: etape ' + model.title, '@animation', customSource({ model, params, courbe }), '@fin', ':::'].join(
      '\n'
    );
  const fields = model.params.map((s) => s.id + '=' + (params[s.id] ?? s.def));
  return [
    '::: etape ' + model.title,
    '@animation',
    'modele: ' + model.id + (fields.length ? ' | ' + fields.join(' ; ') : ''),
    ...(courbe ? [] : ['courbe: non']),
    '@fin',
    ':::'
  ].join('\n');
}
