/** Autocomplétion du format des cours : blocs, commandes, lignes des tableaux et des courbes, en-tête. */
import {
  snippetCompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult
} from '@codemirror/autocomplete';

const BLOCKS: [string, string][] = [
  ['enonce', 'énoncé affiché en haut, sans animation'],
  ['question', 'rappel d’une question (Q1)'],
  ['etape', 'étape de la solution (1.2)'],
  ['conclusion', 'conclusion encadrée en vert'],
  ['note', 'remarque'],
  ['rappel', 'encadré de cours'],
  ['methode', 'encadré « Méthode »'],
  ['definition', 'encadré « Définition »'],
  ['theoreme', 'encadré « Théorème »'],
  ['propriete', 'encadré « Propriété »'],
  ['exemple', 'encadré « Exemple »'],
  ['astuce', 'encadré « Astuce »'],
  ['demonstration', 'étape de démonstration'],
  ['page', 'zone quadrillée pour écrire au stylet']
];

const blockKinds: Completion[] = BLOCKS.map(([label, detail]) => ({ label, detail, type: 'keyword' }));

const commands: Completion[] = [
  snippetCompletion('@pause', { label: '@pause', detail: 'arrêt forcé', type: 'keyword' }),
  snippetCompletion(
    "@tableau\nx: ${-\\infty} ; ${0} ; ${+\\infty}\nsigne ${f'(x)}: ${-} ; 0 ; ${+}\nvariation ${f(x)}: h:${+\\infty} ; b:${0} ; h:${+\\infty}\n@fin",
    {
      label: '@tableau',
      detail: 'tableau de variations ou de signes',
      type: 'keyword'
    }
  ),
  snippetCompletion('@courbe\nx: ${-3} ; ${3}\ny: ${-2} ; ${4}\nfonction: ${x^2 - 1} | ${\\mathcal{C}_f}\n@fin', {
    label: '@courbe',
    detail: 'courbe tracée en direct',
    type: 'keyword'
  }),
  snippetCompletion(
    '@figure\npoint: A(${0} ; ${0})\npoint: B(${6} ; ${0})\npoint: C(${0} ; ${4})\npolygone: A B C\n@fin',
    { label: '@figure', detail: 'figure de géométrie tracée en direct', type: 'keyword' }
  ),
  snippetCompletion('@circuit\nboucle: G[${E}] - K - R[${R} | ${u_R}] - X\n@fin', {
    label: '@circuit',
    detail: 'circuit électrique (série « - », dérivation « // »)',
    type: 'keyword'
  }),
  snippetCompletion(
    '@mecanique\nsupport: plan ${30}\nsolide: ${S}\nmouvement: monte\nforce: \\vec{P} | poids\nforce: \\vec{R} | reaction\n@fin',
    { label: '@mecanique', detail: 'schéma de mécanique : support, solide, forces', type: 'keyword' }
  ),
  snippetCompletion('@animation\nmodele: ${ressort}\n@fin', {
    label: '@animation',
    detail:
      'animation pilotée : cube, sphere, droiteplan, vecteurs, pyramide, methane, helice, libre, mitose, meiose, croisement, axone, coeur, tangente, integrale, suite, binomiale, thales, pythagore, alkashi, inscrit, trigo, galton, montecarlo, rotation, homothetie, translation, mru, mruv, mcu, troisforces, levier, archimede, plan, poulie, planressort, atwood, glissement, demisphere, deuxmasses, travail, chutelibre, parabole, ressort, pendule, chute, champe, champb, lorentz, rayons, cyclotron, solenoide, lenz, refraction, lentille, kepler, osmose, photosynthese, dosagefaible, serie, derivation, atome, liaison, cinetique, dilution, dosage, rc, radioactivite, onde',
    type: 'keyword'
  }),
  snippetCompletion('@chimie\navancement: ${2 H2O2 -> 2 H2O + O2}\ninitial: ${0.02} ; 0 ; 0\n@fin', {
    label: '@chimie',
    detail: 'tableau d’avancement, axe des pH, formule, montage',
    type: 'keyword'
  }),
  snippetCompletion('@genetique\ncroisement: ${AaBb} x ${aabb}\n@fin', {
    label: '@genetique',
    detail: 'échiquier de croisement, arbre généalogique, carte, traduction',
    type: 'keyword'
  }),
  snippetCompletion('@onde\n${lentille}: f=${10cm} ; objet=${-30cm}\n@fin', {
    label: '@onde',
    detail: 'corde, cuve à ondes, diffraction, prisme, réfraction, lentille',
    type: 'keyword'
  }),
  snippetCompletion('@schema\nschema: ${cellule animale}\nlegende: ${noyau}\n@fin', {
    label: '@schema',
    detail: 'schéma de SVT légendé : cellule, mitochondrie, sarcomère, neurone…',
    type: 'keyword'
  }),
  snippetCompletion('@3d\nmolecule: ${CH4}\n@fin', {
    label: '@3d',
    detail: 'scène 3D : molécule, cristal, ADN, particule dans un champ, saisons',
    type: 'keyword'
  }),
  snippetCompletion('@diagramme\nbode: ${passe-bas2} | Q=${2}\n@fin', {
    label: '@diagramme',
    detail: 'prépa : diagramme de Bode, portrait de phase, cycle P-V, diagramme E-pH',
    type: 'keyword'
  }),
  snippetCompletion('@champ\ncharge: q=${1} ; x=${-1} ; y=0\ncharge: q=${-1} ; x=${1} ; y=0\néquipotentielles\n@fin', {
    label: '@champ',
    detail: 'lignes de champ : charges, aimant droit, fils ; équipotentielles',
    type: 'keyword'
  }),
  snippetCompletion('@fin', {
    label: '@fin',
    detail: 'fin du bloc (tableau, courbe, figure, circuit…)',
    type: 'keyword'
  })
];

const blockSnippets: Completion[] = [
  snippetCompletion('::: etape ${1.1} ${Titre}\n${}\n:::', {
    label: '::: etape',
    detail: 'nouvelle étape',
    type: 'keyword'
  }),
  snippetCompletion('::: question ${1}\n${Énoncé de la question}\n:::', {
    label: '::: question',
    detail: 'rappel d’une question',
    type: 'keyword'
  }),
  snippetCompletion('::: conclusion ${1.4} ${Conclusion}\n${}\n:::', {
    label: '::: conclusion',
    detail: 'conclusion',
    type: 'keyword'
  }),
  snippetCompletion('$$\n${a} &= ${b} \\\\\n    &= ${c}\n$$', {
    label: '$$',
    detail: 'formule centrée alignée',
    type: 'keyword'
  })
];

const TABLE_LINES = ['x:', 'signe ', 'variation ', 'pause'];
const CURVE_LINES = [
  'x:',
  'y:',
  'axes: ',
  'repere: orthonorme',
  'grille: oui',
  'fonction: ',
  'droite: ',
  'point: ',
  'tangente: ',
  'asymptote: ',
  'verticale: ',
  'lecture: ',
  'mesures: ',
  'escalier: ',
  'pause'
];
const FIGURE_LINES = [
  'point:',
  'milieu:',
  'intersection:',
  'projete:',
  'symetrique:',
  'rotation:',
  'segment:',
  'droite:',
  'demi-droite:',
  'polygone:',
  'cercle:',
  'parallele:',
  'perpendiculaire:',
  'mediatrice:',
  'bissectrice:',
  'angle:',
  'codage:',
  'longueur:',
  'cadre:',
  'grille: oui',
  'repere: oui',
  'pause'
];
const CIRCUIT_LINES = ['boucle:', 'bascule: 1 | K', 'masse: oui'];
const MECA_LINES = [
  'support: sol',
  'support: plan 30',
  'support: mur',
  'support: plafond',
  'support: astre | T',
  'support: aucun',
  'solide: S',
  'solide: S | bille',
  'ressort: k',
  'fil: 30 | \\theta',
  'mouvement: droite',
  'force: \\vec{P} | poids',
  'force: \\vec{R} | reaction',
  'force: \\vec{f} | frottement',
  'force: \\vec{T} | tension',
  'force: \\vec{F} | gravitation',
  'vitesse: \\vec{v}',
  'acceleration: \\vec{a}',
  'repere: x ; y',
  'trajectoire: 10 ; 45',
  'chrono: 8',
  'satellite: S | 3 | 40',
  'pause'
];
const META = ['id: ', 'titre: ', 'chapitre: ', 'niveau: '];

/** Contexte de la ligne : dans l'en-tête, un @tableau, une @courbe ou une @figure ? */
function where(lines: string[]): 'front' | 'tableau' | 'courbe' | 'figure' | 'circuit' | 'mecanique' | 'text' {
  let front = false;
  let graph: 'tableau' | 'courbe' | 'figure' | 'circuit' | 'mecanique' | null = null;
  lines.forEach((l, i) => {
    const t = l.trim();
    if (t === '---') front = i === 0 ? true : front ? false : front;
    else if (t.startsWith('@tableau')) graph = 'tableau';
    else if (t.startsWith('@courbe')) graph = 'courbe';
    else if (t.startsWith('@figure')) graph = 'figure';
    else if (t.startsWith('@circuit')) graph = 'circuit';
    else if (/^@m[eé]canique/.test(t)) graph = 'mecanique';
    else if (t.startsWith('@fin')) graph = null;
  });
  return front ? 'front' : (graph ?? 'text');
}

export function completeTableau(ctx: CompletionContext): CompletionResult | null {
  const line = ctx.state.doc.lineAt(ctx.pos);
  const before = line.text.slice(0, ctx.pos - line.from);
  // type de bloc après « ::: »
  const kind = /^:::\s*([\wÀ-ÿ-]*)$/.exec(before);
  if (kind) return { from: ctx.pos - (kind[1]?.length ?? 0), options: blockKinds, validFor: /^[\wÀ-ÿ-]*$/ };
  const word = /^\s*([@:$][\w:$]*)$/.exec(before);
  if (word) {
    const from = ctx.pos - (word[1]?.length ?? 0);
    return { from, options: word[1]?.startsWith('@') ? commands : blockSnippets };
  }
  if (!/^\s*[\wÀ-ÿ]*$/.test(before)) return null;
  const prev = ctx.state.doc.sliceString(0, line.from).split('\n');
  const at = where(prev);
  const list =
    at === 'front'
      ? META
      : at === 'tableau'
        ? TABLE_LINES
        : at === 'courbe'
          ? CURVE_LINES
          : at === 'figure'
            ? FIGURE_LINES
            : at === 'circuit'
              ? CIRCUIT_LINES
              : at === 'mecanique'
                ? MECA_LINES
                : null;
  if (!list) return ctx.explicit ? { from: ctx.pos, options: [...blockSnippets, ...commands] } : null;
  const w = /[\wÀ-ÿ]*$/.exec(before)?.[0] ?? '';
  if (!w && !ctx.explicit) return null;
  return { from: ctx.pos - w.length, options: list.map((label) => ({ label, type: 'property' })) };
}
