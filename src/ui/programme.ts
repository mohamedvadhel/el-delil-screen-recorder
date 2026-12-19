/**
 * Cours du programme de mathématiques de 7e D (Mauritanie, docs/COURS-7D.md), fournis avec le Studio.
 *
 * Seuls les identifiants et les titres sont dans le JavaScript de démarrage. Le texte de chaque cours,
 * `lessons/7d-<chapitre>-<n>-….tableau.md`, est copié au build dans `cours/<identifiant>.tableau.md`
 * (vite.config.ts), lu à l'ouverture du cours puis gardé hors connexion par le service worker.
 * La liste est vérifiée par tests/unit/programme-7d.test.ts.
 */

export interface ProgrammeLesson {
  id: string;
  title: string;
  chapitre: string;
}

/** Chapitres dans l'ordre du programme : partie de l'identifiant, titre, puis titre de chaque cours. */
const CHAPTERS: readonly (readonly [string, string, readonly string[]])[] = [
  [
    'complexes',
    'Nombres complexes',
    [
      'Forme algébrique et opérations',
      'Conjugué et module',
      'Argument',
      'Forme trigonométrique et forme exponentielle',
      'Interprétation géométrique',
      'Équations du premier et du second degré',
      'Équations du troisième degré',
      'Complexes et configurations'
    ]
  ],
  [
    'suites',
    'Suites numériques',
    [
      'Modes de définition',
      'Monotonie, bornes et suites périodiques',
      'Convergence, divergence et suites adjacentes',
      'Suites arithmétiques',
      'Suites géométriques',
      'Raisonnement par récurrence'
    ]
  ],
  [
    'fonctions',
    'Généralités sur les fonctions',
    [
      'Ensemble de définition et symétries',
      'Limites, asymptotes et branches infinies',
      'Continuité et théorème des valeurs intermédiaires',
      'Dérivabilité, tangentes et variations',
      'Points particuliers et étude complète',
      'Bijection et fonction réciproque'
    ]
  ],
  [
    'integrales',
    'Primitives et calcul intégral',
    [
      'Primitives',
      'Intégrale et propriétés',
      "Calcul d'aires",
      'Fonction définie par une intégrale et valeur moyenne',
      'Intégration par parties'
    ]
  ],
  [
    'logarithmes',
    'Fonctions logarithmes',
    ['La fonction logarithme népérien', 'Limites, dérivées et primitives', 'Logarithme de base a et logarithme décimal']
  ],
  [
    'exponentielles',
    'Fonctions exponentielles',
    ['La fonction exponentielle', 'Limites, dérivées et primitives', 'Exponentielle de base a et puissances réelles']
  ],
  [
    'equadiff',
    'Équations différentielles',
    ['Équations homogènes du premier et du second ordre', 'Équations avec second membre']
  ],
  [
    'probabilites',
    'Probabilités et échantillonnage',
    [
      'Dénombrement',
      'Probabilité discrète et loi binomiale',
      'Lois continues',
      'Intervalle de fluctuation et prise de décision',
      'Intervalle de confiance et estimation'
    ]
  ]
];

/** Les 38 cours, dans l'ordre du programme. */
export const PROGRAMME_7D: readonly ProgrammeLesson[] = CHAPTERS.flatMap(([slug, chapitre, titles]) =>
  titles.map((t, i) => ({ id: `7d-${slug}-${i + 1}`, title: `${chapitre} ${i + 1} · ${t}`, chapitre }))
);

export const programmeLesson = (id: string): ProgrammeLesson | undefined => PROGRAMME_7D.find((l) => l.id === id);

/** Adresse du texte d'un cours du programme dans l'application. */
export const programmeUrl = (l: ProgrammeLesson): string => `${import.meta.env.BASE_URL}cours/${l.id}.tableau.md`;

const cache = new Map<string, string>();

/** Texte d'un cours du programme (lu une seule fois par session). */
export async function loadProgramme(l: ProgrammeLesson): Promise<string> {
  const hit = cache.get(l.id);
  if (hit !== undefined) return hit;
  const r = await fetch(programmeUrl(l));
  if (!r.ok) throw new Error(`« ${l.title} » n’a pas pu être chargé.`);
  const text = await r.text();
  cache.set(l.id, text);
  return text;
}
